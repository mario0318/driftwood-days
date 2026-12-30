'use strict';

// Evening chores use the same script and saved dice as the activity that follows.
// A light belongs to the island, so changing scenes never takes it away.
//
// Every night he lights something, and no two nights go the same way. The method changes from one night
// to the next, and each method can go several ways: a match goes out, the drill takes four tries, the
// fuel goes up with a whoomph, the batteries are in backwards, the lantern is dry. Rain keeps him to
// the lantern and the flashlight. A bright moon sometimes means he needs nothing at all, and now and
// then the shallows light up on their own. Once in a long while a mirror ball goes up in the palm.
const nightMethods=['sticks','matches','gas','lantern','battery','jar'];
const nightKinds=[...nightMethods,'disco','moon','plankton'];
const fireKinds=['sticks','matches','gas'];
// He puts it somewhere else each night, always on the open sand at the front, and sleeps beside it.
const nightSpots=[[352,384],[424,384],[486,385],[548,384],[610,381]].map(([x,y])=>({x,y}));
const nightSpot=nightSpots[1];
// The mirror ball is set down under the palm before it goes up.
const discoFoot={x:318,y:390};
const nightProp=kind=>fireKinds.includes(kind) ? 'fire-ring' :
  ({lantern:'lamp',battery:'flashlight',jar:'light-jar',disco:'disco-ball'})[kind];
// The same size standing there as in his hand, and that is in propSize (acting.js).
const nightSize=lamp=>propSize[nightProp(lamp.kind)];
const nightFoot=lamp=>lamp.kind==='disco' ? discoFoot :
  Number.isFinite(lamp.x) ? {x:lamp.x,y:lamp.y ?? nightSpot.y} : nightSpot;

function nightPosition(lamp) {
  const foot=nightFoot(lamp);
  if(lamp.kind!=='disco') return foot;
  const [px,py]=palmNow(246,240), lift=lamp.lift ?? 0;
  return {x:foot.x+(px+16-foot.x)*lift,y:foot.y+(py+68-foot.y)*lift};
}

// What stands on the open sand through one scene after another, for his walks (wayRound in locomotion.js).
// The same for what a scene leaves lying on the sand: {p,x,y,s,a}, as catalogLeftovers gives it.
// Furniture has no outline of its own (paintedOutlines), so there it is the width of the painting.
function paintedPrint(p,s) {
  const art=typeof paintedObjects==='undefined' ? null : paintedObjects.get(p), size=Math.abs(s);
  return art ? {low:-art.displayWidth*art.anchorX*size,high:art.displayWidth*(1-art.anchorX)*size,foot:art.displayHeight*(1-art.anchorY)*size} : null;
}
// What is drawn by its foot (drawStanding in camp.js) has its foot at y. `on` is the sand a thing stands on, if the scene says so.
function lyingThings(things) {
  return things.map(({p,x,y,s=1,a=0,draw,shadow})=>{
    // Where only the long scenes are loaded nothing has been measured, and a thing is as wide as a book.
    const print=typeof footprintOf==='function' ? footprintOf(p,s,a) ?? paintedPrint(p,s) : {low:-13,high:13,foot:0};
    const foot=print && y+(typeof drawStanding==='function' && draw===drawStanding ? 0 : print.foot);
    // Up on something else it is in nobody's way. What it stands on is.
    if(Number.isFinite(shadow) && Math.abs(foot-shadow)>8) return null;
    return print && {x:x+(print.low+print.high)/2,foot,half:(print.high-print.low)/2+27,front:7,
      // Something wide is deep as well.
      back:Math.max(10,6+(print.high-print.low)*.25)};
  }).filter(Boolean);
}

function standingOn(world,except) {
  const all=[], thing=(x,y,half)=>all.push({x,foot:y,half,front:9,back:14});
  if(Number.isFinite(world?.treasure) && !except?.has('treasure')) thing(...keepsakes.treasure,40);
  if(world?.chest && !except?.has('chest')) thing(world.chest.x,world.chest.y,48);
  // The stones at the foot of the posts, once the hut has got that far.
  if(world?.hut>=9 && typeof hutAt!=='undefined' && !except?.has('hut')) for(const side of [-1,1]) all.push({x:hutAt[0]+side*50,foot:hutAt[1]+4,half:38,front:7,back:10});
  const lamp=world?.nightLight;
  if(lamp && !lamp.held && !['moon','plankton','disco'].includes(lamp.kind)) {const {x,y}=nightFoot(lamp);all.push({x,foot:y,half:33,front:12,back:20});}
  return all;
}

// That close he stands or squats. Sitting down there he would have his toes in the stones.
const lightStep=40;
// His light stands somewhere else every night, so a scene may send him right on top of it. He stops beside it.
function clearOfLight(world,px,py,face=0) {
  const lamp=world?.nightLight;
  if(!lamp || lamp.held || ['moon','plankton','disco'].includes(lamp.kind)) return px;
  const {x,y}=nightFoot(lamp);
  // To tend it he stands closer than he sits. With his legs out his toes reach farthest, so more room when he looks at it.
  if(Math.abs(px-x+lightStep)<.01) return px;
  const side=px<x ? -1 : 1, room=face===-side ? 60 : 50;
  return Math.abs(px-x)<room-1 && Math.abs(py-y)<16 ? x+side*room : px;
}

// The sand a short scene needs, read off its script: where he stands in it and where its things lie, as [left,right].
// The few that are drawn by hand say nothing about their things and get a fair piece of the beach. A long scene that
// works in one place says so itself, as "sand:[left,right]". The others make room (clearMark, bedside, outSpot).
const sandOf=new Map();
function sandFor(title) {
  if(sandOf.has(title)) return sandOf.get(title);
  if(pastimes.has(title)) {const own=pastimes.get(title).sand ?? [];return Array.isArray(own[0]) ? own : own.length ? [own] : [];}
  const [kind,poses]=stories.get(title) ?? [], home=episodes.find(([name])=>name===title)?.[1], needed=[];
  if(!kind || home===undefined) return needed;
  const sprites=settledSprites(kind);
  if(!sprites) needed.push([home-60,home+130]);
  else {
    const {moves=[],body=[]}=beatOptions.get(kind) ?? {};
    for(const [at] of [...poses,...moves,...body]) {
      const stands=home+(moveAt(kind,at)?.[1] ?? 0)+bodyOffsetAt(kind,at)[0];
      needed.push([stands-24,stands+24]);
    }
    // And the few steps he takes while the story waits.
    for(const [,dx] of catalogPolish.get(kind)?.moves ?? []) needed.push([home+dx-24,home+dx+24]);
    for(const {p,k} of sprites) {
      let before=null;
      for(const [,px,py,scale,angle] of k ?? []) {
        const print=footprintOf(p,Math.abs(scale),angle ?? 0), foot=py+(print?.foot ?? 0);
        const down=foot>-26 && foot<24 ? [home+px+(print?.left ?? -8),home+px+(print?.right ?? 8)] : null;
        if(down) needed.push(before ? [Math.min(before[0],down[0]),Math.max(before[1],down[1])] : down);
        before=down;
      }
    }
  }
  sandOf.set(title,needed);
  return needed;
}

// His light stands on the open sand all night. A short scene that needs that very spot is not on until it is gone.
const lightRoom=30;
function lightInTheWay(world,title) {
  const lamp=world?.nightLight;
  if(!lamp || ['moon','plankton','disco'].includes(lamp.kind)) return false;
  // Where he sleeps goes along with the light (shore.js), and everything in that scene with him.
  const [,home,how]=episodes.find(([name])=>name===title) ?? [];
  const x=nightFoot(lamp).x-(how==='nap' && !pastimes.has(title) ? bedside({world,darkness:1},home)-home : 0);
  return sandFor(title).some(([left,right])=>x>left-lightRoom && x<right+lightRoom);
}

// Where he lies down. After dark that is beside his light, on whichever side there is more beach, with
// enough room between them. By day, or with nothing burning, it is wherever the scene would have had him.
function bedside(s,otherwise) {
  const lamp=s.world.nightLight;
  if(!lamp || lamp.held || eveningDarkness(s)<.3 || ['moon','plankton'].includes(lamp.kind)) return otherwise;
  if(lamp.kind==='disco') return 430;
  const {x}=nightFoot(lamp);
  // Further down the beam of a flashlight, where it is not shining straight in his face.
  if(lamp.kind==='battery') return x<500 ? x+138 : x-130;
  return x<500 ? x+92 : x-80;
}

// Rain puts a fire out, any rain and any fire: the flames go in a cloud of steam, and it stays out until he sees to it.
const dousing=.08;
function rainedOut(world,rain) {
  const lamp=world?.nightLight;
  if(!(rain>dousing) || !lamp?.lit || lamp.held || !fireKinds.includes(lamp.kind)) return false;
  lamp.lit=false;
  lamp.drowned=true;
  return true;
}
// Cooking and parties need a dry sky for as long as they last, and so do the short scenes round a fire of their own.
const needsFire=new Set(['Catch of the day','Housewarming']), burnsWood=new Map();
function rainsOnTheFire(title,skyTime) {
  if(!burnsWood.has(title)) {
    const kind=stories.get(title)?.[0];
    burnsWood.set(title,needsFire.has(title) || ['supper','tea','crosswind_supper'].includes(kind) || Boolean(keyframedBeats.get(kind)?.some(({p})=>p==='fire' || p==='flames')));
  }
  if(!burnsWood.get(title)) return false;
  const long=needsFire.has(title) ? minutesFor(title,1)*60+90 : 75;
  for(let ahead=0;ahead<=long;ahead+=15) if(weatherAt(skyTime+ahead).rain>dousing) return true;
  return false;
}

function eveningDarkness(s) {
  return Number.isFinite(s.skyHour) ? islandClock(s.t,s.skyHour).darkness : s.darkness;
}

// Where he stands to tend it.
function* toLight(s,lamp) {
  // Far enough back that his feet stay out of the stone ring. Behind the flashlight, so he can lay it down the way he holds it.
  // As far up the beach as the light, or it would climb the sand by itself when he lets go.
  const {x,y}=nightFoot(lamp), way=lamp.kind==='battery' ? torchWay(lamp) : 1;
  yield* s.go(x-lightStep*way,y,way);
}

// The light belongs to the island and what he holds to the scene, so for a moment it travels between the two like
// everything else he puts down or picks up (s.hold in pastimes.js). Only the drawing knows, and it is never saved.
const nightTravel=new WeakMap();
function setLight(s,lamp) {
  const at=s.held.find(({p})=>p===nightProp(lamp.kind))?.at;
  s.hold();
  lamp.held=false;
  if(at && s.t-at.t<.2) nightTravel.set(lamp,{s,at,since:s.t});
}
// How far the middle of a painted thing is above the spot it stands on.
function standingBase(p,size) {
  const art=typeof paintedObjects==='undefined' ? null : paintedObjects.get(p);
  return art ? art.displayHeight*(1-art.anchorY)*size : 0;
}
function takeLight(s,lamp) {
  const p=nightProp(lamp.kind), size=nightSize(lamp);
  const {x,y}=lamp.kind==='battery' ? torchGeometry(lamp) : nightFoot(lamp);
  lamp.held=true;
  s.pickedUp({p,x,y:y-standingBase(p,size),s:size});
  s.hold([p,size]);
}
function* fetch(s,lamp,...items) {
  yield* s.stash(...items);
  yield* toLight(s,lamp);
}

// What tonight is going to be. The dice are the scene's own, so a scene picked up again chooses the same.
function pickNight(s,now) {
  const world=s.world, last=world.lastNightMethod, wet=(s.rain ?? 0)>.2 || s.rainWithin(60)>dousing;
  // The first mirror ball can come two days after his first evening, and then about once a week.
  if(!world.nextDisco) world.nextDisco=now+2*86400000;
  if(!wet && now>=world.nextDisco && s.chance(.35)) {
    world.nextDisco=now+6*86400000;
    return 'disco';
  }
  // In the rain nothing on the open sand would stay lit.
  if(wet) return s.choose(['lantern','battery'].filter(kind=>kind!==last));
  if((s.moon ?? 0)>.85 && last!=='moon' && s.chance(.3)) return 'moon';
  if(last!=='plankton' && s.chance(.07)) return 'plankton';
  return s.choose(nightMethods.filter(kind=>kind!==last));
}

function* eveningChore(s,ahead=0,title=s.title) {
  // A scene saved before these chores existed finishes with its original timing and dice.
  if(s.evenings===false) return;
  if(s.lying || s.breathAt!==null || s.held.length || s.nightBusy) return;
  const dark=eveningDarkness(s), now=s.now(), old=s.world.nightLight;
  // He gets ready if dusk falls within the next few minutes, not in the middle of the afternoon.
  const looking=Math.min(ahead,480);
  const duskSoon=Number.isFinite(s.skyHour) && Array.from({length:Math.ceil(looking/60)},(_,i)=>
    islandClock(s.t+(i+1)*60,s.skyHour).darkness).some(value=>value>=.3);
  if(old?.drowned && !old.held && (dark>=.3 || duskSoon)) {yield* mournFire(s,old);if(s.world.nightLight) return;}
  // A dawn cleanup waits until he is awake and has finished what he was doing.
  else if(old && (dark<.15 && !duskSoon || now-old.at>2400000)) yield* putAway(s,old);
  if((dark<.3 && !duskSoon) || s.world.nightLight) return;
  s.nightBusy=true;
  const home=[s.x,s.y,s.face];
  const kind=pickNight(s,now);
  const lamp=s.world.nightLight={kind,at:s.now(),lit:false,held:true};
  if(kind!=='disco') {
    const before=s.world.lastNightSpot;
    // The party needs room for its guests on the right of the fire.
    const room=nightSpots.filter(spot=>spot.x!==before && (spot.x<500 || !partyIsDue(s.world)));
    // Never at the door of his hut, and not where the scene he is about to play needs the sand. On a holiday it
    // leaves the beach free for what belongs to that night.
    const holiday=holidayAt(new Date(s.now())), tonight=holiday ? episodes.filter(([title,,,,,,tag])=>tag===holiday.tag && nightScenes.has(title)) : [];
    const suits=titles=>({x,y})=>!titles.some(title=>lightInTheWay({nightLight:{kind,x,y}},title));
    const clear=room.filter(({x})=>!(s.world.hut>0 && Math.abs(x-hutAt[0])<60)).filter(suits([title]));
    const free=clear.filter(suits(tonight.map(([name])=>name)));
    Object.assign(lamp,s.choose(free.length ? free : clear.length ? clear : room));
    s.world.lastNightSpot=lamp.x;
  }
  if(kind==='lantern' && s.world.finds?.includes('lamp')) lamp.own=true;
  s.world.lastNightMethod=kind;
  yield* s.act(['scan',2.5],['ponder',2,'huh']);
  yield* lighting[kind](s,lamp);
  lamp.held=false;
  if(s.held.length) yield* s.stash();
  yield* s.go(...home);
  s.nightBusy=false;
}

// The rain has had his fire. He looks at it, he looks up, and he shakes his fist at the sky. When it is dry again he gets it
// going once more, and as long as it rains he clears it away and fetches something that rain cannot blow out.
function* mournFire(s,lamp) {
  s.nightBusy=true;
  const home=[s.x,s.y,s.face];
  yield* toLight(s,lamp);
  yield* s.act(['wide',1.2,'gasp'],['ready',.5],['crouch',1.4,'blow'],['scratch-head',1.2,'sigh'],['ready',.4],['high',.9,'grumble'],['wide',.5],['high',.9,'grumble'],['ready',.6]);
  if(s.rainWithin(40)<=dousing) {
    yield* fetch(s,lamp,['matchbox',propSize.matchbox]);
    // Wet wood. The first ones only fizz.
    yield* s.act(['strike',1.3],['offer',.9,'fizz'],['scratch-head',1.2,'grumble'],['strike',1.3],['crouch',1.6,'blow'],['crouch',1.4,'blow']);
    yield* catchFire(s,lamp);
    yield* s.stash();
  } else {
    yield* s.act(['crouch',1.5]);
    takeLight(s,lamp);
    s.world.nightLight=null;
    yield* s.stash();
  }
  yield* s.go(...home);
  s.nightBusy=false;
}

// In the morning everything goes back where it came from.
function* putAway(s,old) {
  s.nightBusy=true;
  // Moonlight and the glowing shallows leave nothing behind.
  if(['moon','plankton'].includes(old.kind)) {
    s.world.nightLight=null;
    s.nightBusy=false;
    return;
  }
  const home=[s.x,s.y,s.face];
  yield* toLight(s,old);
  if(old.kind==='disco' && old.lift) {
    s.hold(['spool',propSize.spool]);
    s.strike('reach');
    yield s.to(old,{lift:0},5);
    yield* fetch(s,old);
  }
  if(fireKinds.includes(old.kind) && !old.drowned) {
    yield* fetch(s,old,['bucket',propSize.bucket]);
    yield* s.act(['offer',1.8,'pour']);
    old.lit=false;
    yield* fetch(s,old);
  } else {
    yield* s.act(['crouch',1.4]);
    old.lit=false;
  }
  yield* s.act(['crouch',1.5]);
  takeLight(s,old);
  if(old.own) {
    // His own lamp goes back with the rest of his things.
    s.world.nightLight=null;
    yield* s.stash();
  } else {
    s.world.nightLight=null;
    if(old.kind==='jar') {
      yield* s.go(690,390,1);
      yield* s.act(['offer',2.5,'pour'],['crouch',1.5]);
    }
    yield* s.stash();
  }
  yield* s.go(...home);
  s.nightBusy=false;
}

// The stone ring, and something to burn in it. Some nights the wood comes off the beach first.
function* layFire(s,lamp) {
  yield* fetch(s,lamp,['fire-ring',propSize['fire-ring']]);
  yield* s.act(['crouch',1.5]);
  setLight(s,lamp);
  if(s.chance(.3)) {
    yield* s.go(s.between(560,700),392,1);
    yield* s.act(['scan',2],['crouch',1.8,'wood-drag']);
    s.hold(['kindling',propSize.kindling]);
    yield* s.act(['ready',1]);
    yield* toLight(s,lamp);
  } else yield* fetch(s,lamp,['kindling',propSize.kindling]);
  yield* s.act(['crouch',2],['offer',1.5]);
  s.hold(); // The twigs are laid into the painted log pile.
}

function* catchFire(s,lamp) {
  lamp.lit=true;
  delete lamp.drowned;
  s.play('fire');
  yield* s.act(['offer',3],['ready',2.5,'hum']);
}

// He has rubbed sticks for long enough, and something up there has been watching.
function* fromAbove(s,lamp) {
  s.hold();
  yield* s.act(['ready',2,'grumble'],['scan',2]);
  const ufo=s.add('ufo',1040,70,{s:.7,bob:3});
  s.play('ufo');
  yield* s.act(['scan',s.to(ufo,{x:nightFoot(lamp).x+6,y:nightFoot(lamp).y-172},9)]);
  yield* s.act(['wide',1.6,'gasp']);
  const beam=s.add('beam',ufo.x,ufo.y+12,{s:1,o:0,layer:'glow'});
  s.play('ufo-beam');
  yield s.to(beam,{o:1},1.2);
  lamp.lit=true;
  s.play('fire');
  yield s.to(beam,{o:0},1.4);
  s.remove(beam);
  yield* s.act(['high',2,'laugh'],['wave',2]);
  s.play('ufo');
  yield* s.act(['wave',s.to(ufo,{x:-90,y:40},6)]);
  s.remove(ufo);
  yield* s.act(['offer',2.5],['ready',2,'hum']);
}

const lighting={
  *sticks(s,lamp) {
    yield* layFire(s,lamp);
    yield* fetch(s,lamp,['fire-drill',propSize['fire-drill']]);
    const tries=s.choose([1,2,2,3,4]);
    for(let i=0;i<tries;i++)
      yield* s.act(['strike',3.5,'sand-scratch'],['crouch',1.6,i ? 'blow' : ''],['scratch-head',1.4,i===tries-1 ? 'sigh' : 'huh']);
    if(tries>=3 && s.chance(.15)) return yield* fromAbove(s,lamp);
    if(tries>=3 && s.chance(.5)) {
      // He gives up on the drill and gets the matches.
      yield* s.act(['ready',1.5,'grumble']);
      yield* fetch(s,lamp,['matchbox',propSize.matchbox]);
      yield* s.act(['strike',1.6],['crouch',1.5]);
    } else yield* s.act(['strike',3,'sand-scratch'],['crouch',2,'blow']);
    yield* catchFire(s,lamp);
  },
  *matches(s,lamp) {
    yield* layFire(s,lamp);
    yield* fetch(s,lamp,['matchbox',propSize.matchbox]);
    const duds=s.choose([0,1,1,2]);
    for(let i=0;i<duds;i++) yield* s.act(['strike',1.4],['offer',1,'fizz'],['scratch-head',1.6,i ? 'grumble' : 'huh']);
    yield* s.act(['strike',1.4],['crouch',1.8]);
    // Some nights it only smoulders until he blows on it.
    if(s.chance(.4)) yield* s.act(['crouch',1.6,'blow'],['scratch-head',1],['crouch',1.6,'blow']);
    yield* catchFire(s,lamp);
  },
  *gas(s,lamp) {
    yield* layFire(s,lamp);
    yield* fetch(s,lamp,['fuel-can',propSize['fuel-can']]);
    const generous=s.chance(.35);
    yield* s.act(['offer',generous ? 3.4 : 2,'pour'],['crouch',1.5]);
    // He puts the fuel away before bringing a match anywhere near the wood.
    yield* fetch(s,lamp,['matchbox',propSize.matchbox]);
    yield* s.act(['strike',1.6],['crouch',1.2]);
    if(generous) {
      lamp.lit=true;
      lamp.flare=1;
      s.play('whoosh');
      s.to(lamp,{flare:0},4);
      yield* s.go(nightFoot(lamp).x-62,392,1,1.4);
      yield* s.act(['wide',1.6,'gasp'],['ready',1.4],['wide',1.4,'laugh']);
      yield* toLight(s,lamp);
    }
    yield* catchFire(s,lamp);
  },
  *lantern(s,lamp) {
    yield* fetch(s,lamp,['lamp',propSize.lamp]);
    yield* s.act(['crouch',1.5]);
    setLight(s,lamp);
    if(s.chance(.35)) {
      // It is dry.
      yield* s.act(['crouch',1.2],['scratch-head',1.6,'huh']);
      yield* fetch(s,lamp,['fuel-can',propSize['fuel-can']]);
      yield* s.act(['crouch',1],['offer',2.4,'pour']);
    }
    yield* fetch(s,lamp,['matchbox',propSize.matchbox]);
    if(s.chance(.4)) yield* s.act(['crouch',2],['reach',1.6],['scratch-head',1.2]); // the wick wants trimming
    yield* s.act(['strike',1.4],['crouch',1.6]);
    lamp.lit=true;
    yield* s.act(['offer',2],['ready',2.5,'hum']);
  },
  *battery(s,lamp) {
    yield* fetch(s,lamp,['flashlight',propSize.flashlight]);
    yield* s.act(['strike',1.4],['scratch-head',2.2,'huh']);
    yield* s.act(['crouch',1.2]);
    setLight(s,lamp);
    yield* fetch(s,lamp,['batteries',propSize.batteries]);
    yield* s.act(['crouch',2],['strike',1.6]);
    s.hold(); // The batteries go inside the flashlight.
    if(s.chance(.3)) yield* s.act(['scratch-head',1.8,'grumble'],['crouch',2.2],['strike',1.4]); // in backwards
    lamp.lit=true;
    if(s.chance(.4)) {
      // A loose contact. A tap sorts it out.
      for(let i=0;i<3;i++) {lamp.lit=false;yield .3;lamp.lit=true;yield .5;}
      yield* s.act(['crouch',1,'bonk'],['ready',1]);
    }
    if(s.chance(.5)) {
      // He plays the beam over the water before he leaves it pointing at the sea.
      yield* s.act(['half-reach',s.to(lamp,{aim:-.45},2.5)],['half-reach',s.to(lamp,{aim:.35},3)],['ready',s.to(lamp,{aim:0},2)]);
    }
    yield* s.act(['half-reach',2],['ready',3,'hum']);
  },
  *jar(s,lamp) {
    // A little luminous seawater, returned to the shore in the morning.
    s.world.nightLight=null;
    yield* fetch(s,lamp,['light-jar',propSize['light-jar']]);
    yield* s.go(690,390,1);
    yield* s.act(['crouch',3,'pour'],['offer',3],['ponder',2.5]);
    if(s.chance(.4)) yield* s.act(['wide',1.2,'jelly-high'],['offer',1.6,'jelly-chord']); // a shake makes it brighter
    yield* toLight(s,lamp);
    yield* s.act(['crouch',1.5]);
    setLight(s,lamp);
    s.world.nightLight=lamp;
    lamp.lit=true;
    yield* s.act(['ready',3.5,'hum']);
  },
  // He wades in to rinse his hands and the shallows light up around him.
  *plankton(s,lamp) {
    yield* s.go(s.between(620,700),392,1);
    yield* s.act(['scan',2],['crouch',2.2,'drip']);
    lamp.held=false;
    lamp.lit=true;
    yield* s.act(['wide',1.6,'gasp'],['crouch',2,'drip'],['high',1.8,'laugh'],['sit',4],['gaze',3,'hum']);
  },
  // A full moon. He gets as far as the matches, then thinks better of it.
  *moon(s,lamp) {
    lamp.held=false;
    yield* s.act(['scan',2],['gaze',3,'hum']);
    if(s.chance(.5)) {
      yield* s.stash(['matchbox',propSize.matchbox]);
      yield* s.act(['ready',1],['gaze',2.5]);
      yield* s.stash();
    }
    yield* s.act(['sit',2],['gaze',5,'sigh'],['gaze',4,'hum']);
  },
  // Once in a long while. The ball goes up in the palm, the radio comes out, and a crab drops by.
  *disco(s,lamp) {
    yield* fetch(s,lamp,['disco-ball',propSize['disco-ball']]);
    yield* s.act(['crouch',1.5]);
    setLight(s,lamp);
    lamp.lift=0;
    yield* fetch(s,lamp,['spool',propSize.spool]);
    yield* s.act(['crouch',2],['reach',2]);
    yield s.to(lamp,{lift:1},6);
    yield* s.act(['reach',2],['gaze',2,'huh']);
    yield* s.stash(['radio',propSize.radio]);
    yield* s.go(352,388,1);
    yield* s.act(['crouch',1.4]);
    s.hold();
    const radio=s.add('radio',382,384,{s:propSize.radio,shadow:true});
    yield* s.act(['reach',1.4,'radio-tune'],['listen',1.8,'radio-static'],['reach',1.2,'radio-tune']);
    lamp.lit=true;
    s.play('antenna-click');
    const tune=s.run(function*() {while(true) {s.play('radio-melody');yield 7;}}());
    yield* s.act(['wide',1.6,'laugh']);
    const crab=addCrab(s,1000,434,.9);
    s.run(crabWalk(s,crab,468,14,392));
    const hop=s.run(function*() {
      yield ()=>!crab.moving && crab.x<469;
      while(true) {s.play('crab-castanet');yield s.to(crab,{y:381,a:.14},.25);yield s.to(crab,{y:392,a:-.14},.25);yield .5;}
    }());
    for(let i=0;i<14;i++) {
      s.face=i%2 ? -1 : 1;
      yield* s.act(['high',.7],['wide',.7],['wave',.7],['wide',.6]);
      if(i===6) {s.face=1;yield* s.act(['ready',1.4,'huh'],['wave',1.6,'hey']);}
    }
    s.stop(hop);
    s.stop(tune);
    s.to(crab,{y:392,a:0},.3);
    s.face=1;
    yield* s.act(['high',2.2,'applause'],['ready',1.5,'laugh']);
    s.run(function*() {yield* crabWalk(s,crab,1010,13,434);s.remove(crab);}());
    yield* s.act(['wave',2.4],['ready',1]);
    yield* s.go(radio.x-30,388,1);
    yield* s.act(['crouch',1.4]);
    s.remove(radio);
    s.hold(['radio',propSize.radio]);
    yield* s.stash();
    yield* toLight(s,lamp);
    yield* s.act(['sit',3],['gaze',5,'hum'],['gaze',3,'sigh']);
  },
};

function drawNightLight(ctx,world,time,visible=()=>true) {
  const lamp=world.nightLight, p=lamp && nightProp(lamp.kind);
  if(!p || lamp.held || !visible(nightFoot(lamp).y)) return;
  const {x,y}=nightPosition(lamp), size=nightSize(lamp);
  const travel=nightTravel.get(lamp), part=travel ? 1-ease((travel.s.t-travel.since)/.3) : 0;
  if(part>0) {
    const {at}=travel, rest=lamp.kind==='battery' ? torchGeometry(lamp) : {x,y:y-standingBase(p,size),scale:size,angle:0};
    const px=mix(rest.x,at.x,part), py=mix(rest.y,at.y,part), angle=mix(rest.angle,at.angle,part);
    // Its shadow waits on the sand where it is going.
    castProp(ctx,p,px,py,rest.scale,angle,{level:nightFoot(lamp).y,lifted:true});
    drawProp(ctx,p,px,py,rest.scale,angle);
    return;
  }
  if(lamp.kind==='battery') {
    const local=torchGeometry(lamp,{x:0,y:0}),torch=torchGeometry(lamp);
    castShadow(ctx,'night battery '+torch.way+' '+torch.aim.toFixed(2),pen=>
      drawProp(pen,'flashlight',local.x,local.y,local.scale,local.angle),x,y,{level:nightFoot(lamp).y});
    drawProp(ctx,'flashlight',torch.x,torch.y,torch.scale,torch.angle);
    return;
  }
  if(lamp.kind==='disco' && lamp.lift>0) {
    const [px,py]=palmNow(246,240);
    ctx.save();ctx.strokeStyle='#a99772';ctx.lineWidth=.75;
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y-32);ctx.stroke();ctx.restore();
  }
  castShadow(ctx,'night '+lamp.kind+(lamp.own ? ' own' : ''),pen=>drawStanding(pen,{p,x:0,y:0,s:size}),x,y,{level:nightFoot(lamp).y});
  drawStanding(ctx,{p,x,y,s:size});
}

// Every light burning tonight, as the dark (lighting.js), the shadows and the lit sides of things
// (shadows.js) need it: where the flame is, the sand under it, how far it reaches, its color and how
// strong it is now. A fire is wide, warm and never still, and grows when it flares; rain puts it out. A
// lantern behind its glass only breathes. The flashlight is cool, white and perfectly steady. The main
// light comes first in the list.
const nightLook={sticks:[370,[255,160,78],.95],matches:[340,[255,164,84],.92],gas:[360,[255,170,92],.94],
  lantern:[300,[255,196,120],.88],battery:[250,[222,236,255],.92],jar:[230,[112,228,206],.74],disco:[200,[228,224,250],.3]};
// The color it shows things in: a fire about 1900 K, a lantern 2200 K, the flashlight a little bluer than day.
const nightTint={sticks:'255,186,108',matches:'255,188,112',gas:'255,192,116',lantern:'255,206,138',
  battery:'198,222,255',jar:'104,236,210',disco:'214,208,255'};
// How far above the sand each one burns, which decides how long the shadows are, how soft it makes them
// (a wide flame more than a small bulb) and how much of the shade it takes. The mirror ball sends light
// from everywhere at once and the glowing shallows light the sand from the side, so neither throws a shadow.
const nightShadow={sticks:[44,.55,1],matches:[42,.55,1],gas:[46,.6,1],lantern:[30,.3,.9],battery:[26,.35,.95],jar:[24,.4,.62]};
// Three slow waves that never line up, with now and then a quick dip.
const fireFlicker=time=>.89+.055*Math.sin(time*7.3)+.035*Math.sin(time*13.1+1.3)+.02*Math.sin(time*2.1)
  -.07*Math.max(0,Math.sin(time*1.37)*Math.sin(time*4.9))**4;
// It points along the sand at the middle of the island, wherever he has put it.
const torchWay=lamp=>nightFoot(lamp).x>500 ? -1 : 1;
// The painting's lens is at its right end. Body, lens and beam share this
// transform, including when it points left or he tips it to sweep the water.
function torchGeometry(lamp,at=nightPosition(lamp)) {
  const size=nightSize(lamp),way=torchWay(lamp),aim=(lamp.aim ?? 0)-.07;
  const art=typeof paintedObjects==='undefined' ? null : paintedObjects.get('flashlight');
  const wide=(art?.displayWidth ?? 25)*size,high=(art?.displayHeight ?? 13)*size;
  const c=Math.cos(aim),sn=Math.sin(aim),x=at.x,y=at.y-wide*.5*Math.abs(sn);
  const lens={x:x+way*(wide*.48*c+high*.5*sn),y:y+wide*.48*sn-high*.5*c};
  return {x,y,scale:way*size,angle:way*aim,way,aim,lens};
}
// Nothing goes from dark to light in one picture. A fire takes hold, a wick comes up, a bulb is quick; and all of
// them die down the same way, also when he has already picked the thing up.
const lampRise={sticks:1.6,matches:1.4,gas:.7,lantern:.9,battery:.14,jar:1.2,disco:.8,plankton:2.5};
const burning={world:null,lamp:null,level:0,time:0};
function lampNow(world,time) {
  const now=world?.nightLight, on=Boolean(now?.lit && !now.held), step=time-burning.time;
  if(burning.world!==world || step<0 || step>1.5) Object.assign(burning,{world,lamp:on ? now : null,level:on ? 1 : 0,time});
  else if(on && burning.lamp && burning.lamp.at!==now.at && step===0) Object.assign(burning,{lamp:now,level:1});
  else if(step>0) {
    if(on) burning.lamp=now;
    const {lamp}=burning;
    if(lamp) burning.level=Math.max(0,Math.min(1,burning.level+(on ? 1 : -1)*step/lampRise[lamp.kind]));
    if(!on && burning.level<=0) burning.lamp=null;
    burning.time=time;
  }
  // Where it stood while it was lit, for the moment it takes to go out.
  if(on) burning.at={x:burning.lamp.x,y:burning.lamp.y};
  return burning.lamp && burning.level>0 ? {lamp:on ? burning.lamp : {...burning.lamp,...burning.at},level:ease(burning.level)} : null;
}

function nightLights(world,darkness,time,weather) {
  const lights=[], dark=ease((darkness-.12)/.5);
  if(dark<.02) return lights;
  const lit=lampNow(world,time), lamp=lit?.lamp, night=dark*(lit?.level ?? 0);
  if(lamp && night>.002) {
    if(lamp.kind==='plankton') {
      for(let i=0;i<glowingShallows.length-1;i++) {
        const [ax,ay]=glowingShallows[i], [bx,by]=glowingShallows[i+1];
        lights.push({x:(ax+bx)/2,y:(ay+by)/2+9,ground:(ay+by)/2+9,reach:150,color:[96,232,214],tint:'96,232,214',spot:true,
          strength:.46*night*(.8+.2*Math.sin(time*.8+i*1.7))});
      }
    } else if(nightLook[lamp.kind]) {
      const [reach,color,strength]=nightLook[lamp.kind], {x,y}=nightPosition(lamp), fire=fireKinds.includes(lamp.kind);
      const flare=lamp.flare ?? 0, own=lamp.kind==='lantern' && lamp.own ? .92 : 1, ground=nightFoot(lamp).y;
      const flicker=fire ? fireFlicker(time) : lamp.kind==='lantern' ? .97+.03*Math.sin(time*5.1) : 1;
      const torch=lamp.kind==='battery' ? torchGeometry(lamp) : null;
      lights.push({x:torch?.lens.x ?? x,y:torch?.lens.y ?? y-12,ground,reach:reach*own*(1+flare*.4)*(fire ? .9+.1*flicker : 1),color,fire,main:true,tint:nightTint[lamp.kind],
        strength:Math.min(.98,strength*own*flicker*(1+flare*.2))*night*(fire ? 1-.35*Math.min(1,(weather?.rain ?? 0)/dousing) : 1)});
      if(lamp.kind==='battery') {
        // The beam opens as it goes and lights whatever stands in its way.
        const {way,aim,lens}=torch;
        for(const [far,wide,bright] of [[95,150,.85],[200,200,.8],[320,230,.66]])
          lights.push({x:lens.x+way*far*Math.cos(aim),y:ground-34+far*Math.sin(aim)*.5,ground:ground-10+far*Math.sin(aim)*.4,
            reach:wide,color,tint:nightTint.battery,strength:bright*night});
      }
      if(lamp.kind==='disco') for(const {x:bx,y:by,color:tint,strength:bright} of discoBeams(time))
        lights.push({x:bx,y:by-10,ground:by,reach:120,color:tint,tint:tint.join(),spot:true,strength:bright*night});
    }
  }
  return lights;
}

// The mirror ball turns slowly and throws colored beams down across the whole beach. Each spot goes round
// its own wide, flat ring on the sand, brightest at the front and dim as it passes behind.
const discoColors=[[255,92,168],[86,214,255],[255,206,84],[126,255,138],[176,124,255],[255,136,72]];
const discoRings=[[1,0],[.62,.35],[1,1.05],[.5,1.75],[.95,2.2],[.72,3.0],[1,3.6],[.55,4.2],[.9,4.75],[.68,5.45]];
function discoBeams(time) {
  return discoRings.map(([size,from],i)=>{
    const turn=from+time*.32;
    return {x:440+Math.cos(turn)*250*size,y:369+Math.sin(turn)*19*size,color:discoColors[i%discoColors.length],
      strength:.74+.2*Math.sin(turn)};
  });
}

// The front edge of the sand on the right, where the shallows glow.
const glowingShallows=[[878,362],[888,376],[785,382],[736,386],[660,394],[601,398],[560,399]];

// The ring has its own logs, so only flames go on them. The first drops press them down, and then they are out.
function nightFlames(ctx,x,y,level,flare,time,weather) {
  drawProp(ctx,'flames',x,y-9,.95,0,1,time*11,1-level*(1+flare*.6)*(1-.4*Math.min(1,(weather?.rain ?? 0)/dousing)));
}

// part 'light' leaves out the flames and 'flames' draws only them, so each can be laid down on its own.
function drawNightGlow(ctx,world,darkness,time,weather,part) {
  const lit=lampNow(world,time);
  if(!lit) return;
  const {lamp,level}=lit, night=ease((darkness-.12)/.5)*level;
  const {x,y}=nightPosition(lamp), kind=lamp.kind, fire=fireKinds.includes(kind), flare=lamp.flare ?? 0;
  if(part==='flames') {
    if(fire) nightFlames(ctx,x,y,level,flare,time,weather);
    return;
  }
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const shimmer=kind==='battery' ? 1 : .94+.06*Math.sin(time*3.1)*Math.sin(time*1.7);
  if(kind==='plankton') {
    for(let i=0;i<glowingShallows.length-1;i++) for(let j=0;j<6;j++) {
      const [ax,ay]=glowingShallows[i], [bx,by]=glowingShallows[i+1], k=(j+.5)/6;
      const pulse=.55+.45*Math.sin(time*(.7+((i*4+j)%5)*.13)+i*1.7+j*2.3);
      glow(ax+(bx-ax)*k,ay+(by-ay)*k+9+4*Math.sin(i*3+j),13+7*pulse,'rgba(96,232,214,'+.6*night*pulse+')');
    }
    ctx.restore();
    return;
  }
  const color=kind==='jar' ? '104,220,200' : kind==='battery' ? '222,236,255' : kind==='disco' ? '226,222,240' : '255,180,85';
  const light=nightLights(world,darkness,time,weather)[0];
  if(light) {
    // The sand it lights, as wide and shallow as the dark's hole in lighting.js, then a little air around the flame.
    const ground=light.ground, rx=light.reach*.75;
    ctx.save();
    ctx.translate(light.x,ground);
    ctx.scale(1,.4);
    glow(0,0,rx,'rgba('+light.color+','+(fire ? .13 : .1)*light.strength+')');
    ctx.restore();
    glow(light.x,light.y,(fire ? 58 : 36)*shimmer*(1+flare*.5),'rgba('+color+','+(fire ? .3 : .32)*night+')');
    if(kind!=='disco') shimmerOnWater(ctx,light.x,ground,light,time);
  }
  glow(light?.x ?? x,light?.y ?? y-12,fire ? 13 : 11,'rgba('+color+','+.5*night+')');
  if(fire && part!=='light') {
    ctx.globalCompositeOperation='source-over';
    nightFlames(ctx,x,y,level,flare,time,weather);
  }
  if(kind==='battery') {
    // Widest and faintest at the far end, with a brighter core, and it never wavers.
    const {lens,way,aim}=torchGeometry(lamp);
    ctx.translate(lens.x,lens.y);
    ctx.scale(way,1);
    ctx.rotate(aim);
    for(const [long,wide,bright] of [[430,58,.17],[330,26,.17]]) {
      const beam=ctx.createLinearGradient(0,0,long,0);
      beam.addColorStop(0,'rgba(222,236,255,'+bright*1.1*night+')');
      beam.addColorStop(.25,'rgba(222,236,255,'+bright*night+')');
      beam.addColorStop(1,'rgba(222,236,255,0)');
      ctx.fillStyle=beam;
      ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(long,-wide);ctx.lineTo(long,wide*.8);ctx.lineTo(0,3);ctx.closePath();ctx.fill();
    }
  }
  if(kind==='disco') {
    // Glints on the ball itself, turning with it.
    for(let i=0;i<5;i++) {
      const turn=time*.9+i*1.26, side=Math.sin(turn);
      if(Math.cos(turn)>0) glow(x+side*10,y-26+(i%3-1)*7,2.2,'rgba(255,255,255,'+.8*night*Math.cos(turn)+')');
    }
    const beam=(toX,toY,wide,color,near,far)=>{
      const fromY=y-26, long=Math.hypot(toX-x,toY-fromY) || 1, ux=(toX-x)/long, uy=(toY-fromY)/long;
      const light=ctx.createLinearGradient(x,fromY,toX,toY);
      light.addColorStop(0,'rgba('+color+','+near*night+')');
      light.addColorStop(1,'rgba('+color+','+far*night+')');
      ctx.fillStyle=light;
      // Light has no edge in the air. Several wedges in one another make it brightest in the middle.
      const whole=ctx.globalAlpha;
      ctx.globalAlpha=whole*.2;
      for(const part of [1,.82,.64,.46,.28]) {
        const from=2*part, to=wide*1.25*part;
        ctx.beginPath();
        ctx.moveTo(x-uy*from+ux*9,fromY+ux*from+uy*9);ctx.lineTo(toX-uy*to,toY+ux*to);
        ctx.lineTo(toX+uy*to,toY-ux*to);ctx.lineTo(x+uy*from+ux*9,fromY-ux*from+uy*9);
        ctx.closePath();ctx.fill();
      }
      ctx.globalAlpha=whole;
    };
    // Some light goes up past the leaves and is lost in the air.
    for(let i=0;i<6;i++) {
      const turn=-Math.PI/2+1.35*Math.sin(time*.21+i*1.05), color=discoColors[(i+2)%6];
      beam(x+Math.cos(turn)*300,y-26+Math.sin(turn)*300,22,color,.34,0);
    }
    // The rest lands on the beach: a beam, a pool of its color, and the bright spot in the middle.
    for(const spot of discoBeams(time)) {
      beam(spot.x,spot.y,17,spot.color,.62*spot.strength,.22*spot.strength);
      ctx.save();
      ctx.translate(spot.x,spot.y);
      ctx.scale(1,.34);
      glow(0,0,58,'rgba('+spot.color+','+.5*spot.strength*night+')');
      glow(0,0,26,'rgba('+spot.color+','+.45*spot.strength*night+')');
      ctx.restore();
    }
    // And small flecks of white from the single mirrors.
    ctx.beginPath();polygon(ctx,sand);ctx.clip();
    for(let i=0;i<30;i++) {
      const phase=time*.35+i*2.4, radius=40+(i%6)*52;
      ctx.save();
      ctx.translate(430+Math.cos(phase)*radius,368+Math.sin(phase)*radius*.085);
      ctx.scale(1,.5);
      glow(0,0,7,'rgba(255,255,255,'+.6*night+')');
      ctx.restore();
    }
  }
  ctx.restore();
}

// Its light breaks up on the water in front of the sand, the way the moon's does further out.
const fireGlints=Array.from({length:28},(_,i)=>{
  const chance=n=>{const v=Math.sin((i+1)*37.1+n*19.7)*15731.743;return v-Math.floor(v);};
  return {deep:chance(1)**1.3,side:chance(2)+chance(3)-1,size:.5+chance(4)*.8,pace:1+chance(5)*2.2,phase:chance(6)*Math.PI*2};
});
function shimmerOnWater(ctx,x,ground,light,time) {
  const shore=ground+20, reach=light.reach*.55;
  ctx.save();
  ctx.globalCompositeOperation='screen';
  ctx.fillStyle='rgb('+light.color+')';
  for(const {deep,side,size,pace,phase} of fireGlints) {
    const y=shore+deep*reach*.5, spread=8+deep*reach*.55;
    const flash=Math.max(0,Math.sin(time*pace+phase));
    ctx.globalAlpha=light.strength*flash*flash*.5*(1-deep*.7)*(1-Math.abs(side)*.5);
    if(ctx.globalAlpha<.01) continue;
    ctx.beginPath();
    ctx.ellipse(x+side*spread+Math.sin(time*.9+phase)*2,y,(2+deep*7)*size,.45+deep*.5,0,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}

// The lamp as the light model (lightNow in lighting.js) needs it to work out shadows. That model decides whether it
// is asked at all: only when neither the sun nor the moon gives a direction. The flicker is in the depth of the
// shadows, and a slow sway of the flame moves them by about a pixel.
function lampShade(world,night,time=0,weather) {
  const lit=lampNow(world,time), shape=lit && nightShadow[lit.lamp.kind];
  if(!shape) return null;
  const {lamp,level}=lit, [height,soft,depth]=shape, light=nightLights(world,1,time,weather)[0];
  if(!light) return null;
  const fire=fireKinds.includes(lamp.kind), torch=lamp.kind==='battery' && torchGeometry(lamp), steady=nightLook[lamp.kind];
  const sway=fire ? Math.round((Math.sin(time*1.7)+.6*Math.sin(time*2.9+1))*1.5)/2 : 0;
  return {kind:lamp.kind,far:false,x:light.x+sway,home:light.x,y:light.ground,height,soft,power:steady[2],
    reach:steady[0]*(lamp.kind==='battery' ? 1.7 : 1.15),
    strength:lightRules.lampDepth*depth*night*light.strength/steady[2],
    beam:torch ? {way:torch.way,slope:Math.sin(torch.aim)*.4} : null};
}

// Only at a natural break. In particular, nothing in this routine wakes him up. The housewarming
// keeps its own fire, and uses this one if it is already burning.
for(const [title,activity] of pastimes) {
  if(title==='Housewarming') continue;
  const play=activity.play;
  activity.play=function*(s) {
    yield* eveningChore(s,title==='A quiet while' ? 360 : minutesFor(title,s.pace)*60,title);
    yield* play(s);
  };
}
