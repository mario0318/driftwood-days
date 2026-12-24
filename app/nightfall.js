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
const nightSize=lamp=>lamp.kind==='lantern' ? (lamp.own ? .85 : 1.15) : lamp.kind==='disco' ? 1.2 : 1;
const nightFoot=lamp=>lamp.kind==='disco' ? discoFoot :
  Number.isFinite(lamp.x) ? {x:lamp.x,y:lamp.y ?? nightSpot.y} : nightSpot;

function nightPosition(lamp) {
  const foot=nightFoot(lamp);
  if(lamp.kind!=='disco') return foot;
  const [px,py]=palmPoint(246,240), lift=lamp.lift ?? 0;
  return {x:foot.x+(px+16-foot.x)*lift,y:foot.y+(py+68-foot.y)*lift};
}

// His light stands somewhere else every night, so a scene may send him right on top of it. He stops beside it.
function clearOfLight(world,px,py) {
  const lamp=world?.nightLight;
  if(!lamp || lamp.held || ['moon','plankton','disco'].includes(lamp.kind)) return px;
  const {x,y}=nightFoot(lamp);
  return Math.abs(px-x)<33 && Math.abs(py-y)<16 ? x+(px<x ? -44 : 44) : px;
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

function eveningDarkness(s) {
  return Number.isFinite(s.skyHour) ? islandClock(s.t,s.skyHour).darkness : s.darkness;
}

// Where he stands to tend it.
function* toLight(s,lamp) {
  // Far enough back that his feet stay out of the stone ring.
  const {x}=nightFoot(lamp);
  yield* s.go(x-40,390,1);
}
function* fetch(s,lamp,...items) {
  yield* s.stash(...items);
  yield* toLight(s,lamp);
}

// What tonight is going to be. The dice are the scene's own, so a scene picked up again chooses the same.
function pickNight(s,now) {
  const world=s.world, last=world.lastNightMethod, wet=(s.rain ?? 0)>.2;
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

function* eveningChore(s,ahead=0) {
  // A scene saved before these chores existed finishes with its original timing and dice.
  if(s.evenings===false) return;
  if(s.lying || s.breathAt!==null || s.held.length || s.nightBusy) return;
  const dark=eveningDarkness(s), now=s.now(), old=s.world.nightLight;
  // He gets ready if dusk falls within the next few minutes, not in the middle of the afternoon.
  const looking=Math.min(ahead,480);
  const duskSoon=Number.isFinite(s.skyHour) && Array.from({length:Math.ceil(looking/60)},(_,i)=>
    islandClock(s.t+(i+1)*60,s.skyHour).darkness).some(value=>value>=.3);
  // A dawn cleanup waits until he is awake and has finished what he was doing.
  if(old && (dark<.15 && !duskSoon || now-old.at>2400000)) yield* putAway(s,old);
  if((dark<.3 && !duskSoon) || s.world.nightLight) return;
  s.nightBusy=true;
  const home=[s.x,s.y,s.face];
  const kind=pickNight(s,now);
  const lamp=s.world.nightLight={kind,at:s.now(),lit:false,held:true};
  if(kind!=='disco') {
    const before=s.world.lastNightSpot;
    // The party needs room for its guests on the right of the fire.
    const room=nightSpots.filter(spot=>spot.x!==before && (spot.x<500 || !partyIsDue(s.world)));
    Object.assign(lamp,s.choose(room));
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
    s.hold(['spool',.8]);
    s.strike('reach');
    yield s.to(old,{lift:0},5);
    yield* fetch(s,old);
  }
  if(fireKinds.includes(old.kind)) {
    yield* fetch(s,old,['bucket',.85]);
    yield* s.act(['offer',1.8,'pour']);
    old.lit=false;
    yield* fetch(s,old);
  } else {
    yield* s.act(['crouch',1.4]);
    old.lit=false;
  }
  yield* s.act(['crouch',1.5]);
  old.held=true;
  s.hold([nightProp(old.kind),nightSize(old)]);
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
  yield* fetch(s,lamp,['fire-ring',1]);
  yield* s.act(['crouch',1.5]);
  s.hold();
  lamp.held=false;
  if(s.chance(.3)) {
    yield* s.go(s.between(560,700),392,1);
    yield* s.act(['scan',2],['crouch',1.8,'wood-drag']);
    s.hold(['kindling',.65]);
    yield* s.act(['ready',1]);
    yield* toLight(s,lamp);
  } else yield* fetch(s,lamp,['kindling',.65]);
  yield* s.act(['crouch',2],['offer',1.5]);
  s.hold(); // The twigs are laid into the painted log pile.
}

function* catchFire(s,lamp) {
  lamp.lit=true;
  s.play('fire');
  yield* s.act(['offer',3],['gaze',2.5,'hum']);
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
  yield* s.act(['offer',2.5],['gaze',2,'hum']);
}

const lighting={
  *sticks(s,lamp) {
    yield* layFire(s,lamp);
    yield* fetch(s,lamp,['fire-drill',.8]);
    const tries=s.choose([1,2,2,3,4]);
    for(let i=0;i<tries;i++)
      yield* s.act(['strike',3.5,'sand-scratch'],['crouch',1.6,i ? 'blow' : ''],['ponder',1.4,i===tries-1 ? 'sigh' : 'huh']);
    if(tries>=3 && s.chance(.15)) return yield* fromAbove(s,lamp);
    if(tries>=3 && s.chance(.5)) {
      // He gives up on the drill and gets the matches.
      yield* s.act(['ready',1.5,'grumble']);
      yield* fetch(s,lamp,['matchbox',.8]);
      yield* s.act(['strike',1.6],['crouch',1.5]);
    } else yield* s.act(['strike',3,'sand-scratch'],['crouch',2,'blow']);
    yield* catchFire(s,lamp);
  },
  *matches(s,lamp) {
    yield* layFire(s,lamp);
    yield* fetch(s,lamp,['matchbox',.8]);
    const duds=s.choose([0,1,1,2]);
    for(let i=0;i<duds;i++) yield* s.act(['strike',1.4],['offer',1,'fizz'],['ponder',1.6,i ? 'grumble' : 'huh']);
    yield* s.act(['strike',1.4],['crouch',1.8]);
    // Some nights it only smoulders until he blows on it.
    if(s.chance(.4)) yield* s.act(['crouch',1.6,'blow'],['ponder',1],['crouch',1.6,'blow']);
    yield* catchFire(s,lamp);
  },
  *gas(s,lamp) {
    yield* layFire(s,lamp);
    yield* fetch(s,lamp,['fuel-can',.8]);
    const generous=s.chance(.35);
    yield* s.act(['offer',generous ? 3.4 : 2,'pour'],['crouch',1.5]);
    // He puts the fuel away before bringing a match anywhere near the wood.
    yield* fetch(s,lamp,['matchbox',.8]);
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
    // The one he dug up is a little smaller than the old one.
    yield* fetch(s,lamp,['lamp',lamp.own ? .85 : 1.15]);
    yield* s.act(['crouch',1.5]);
    s.hold();
    lamp.held=false;
    if(s.chance(.35)) {
      // It is dry.
      yield* s.act(['crouch',1.2],['ponder',1.6,'huh']);
      yield* fetch(s,lamp,['fuel-can',.8]);
      yield* s.act(['crouch',1],['offer',2.4,'pour']);
    }
    yield* fetch(s,lamp,['matchbox',.8]);
    if(s.chance(.4)) yield* s.act(['crouch',2],['reach',1.6],['ponder',1.2]); // the wick wants trimming
    yield* s.act(['strike',1.4],['crouch',1.6]);
    lamp.lit=true;
    yield* s.act(['offer',2],['gaze',2.5,'hum']);
  },
  *battery(s,lamp) {
    yield* fetch(s,lamp,['flashlight',.9]);
    yield* s.act(['strike',1.4],['ponder',2.2,'huh']);
    yield* s.act(['crouch',1.2]);
    s.hold();
    lamp.held=false;
    yield* fetch(s,lamp,['batteries',.65]);
    yield* s.act(['crouch',2],['strike',1.6]);
    s.hold(); // The batteries go inside the flashlight.
    if(s.chance(.3)) yield* s.act(['ponder',1.8,'grumble'],['crouch',2.2],['strike',1.4]); // in backwards
    lamp.lit=true;
    if(s.chance(.4)) {
      // A loose contact. A tap sorts it out.
      for(let i=0;i<3;i++) {lamp.lit=false;yield .3;lamp.lit=true;yield .5;}
      yield* s.act(['crouch',1,'bonk'],['ready',1]);
    }
    if(s.chance(.5)) {
      // He plays the beam over the water before he leaves it pointing at the sea.
      yield* s.act(['point',s.to(lamp,{aim:-.45},2.5)],['point',s.to(lamp,{aim:.35},3)],['gaze',s.to(lamp,{aim:0},2)]);
    }
    yield* s.act(['point',2],['gaze',3,'hum']);
  },
  *jar(s,lamp) {
    // A little luminous seawater, returned to the shore in the morning.
    s.world.nightLight=null;
    yield* fetch(s,lamp,['light-jar',1]);
    yield* s.go(690,390,1);
    yield* s.act(['crouch',3,'pour'],['offer',3],['ponder',2.5]);
    if(s.chance(.4)) yield* s.act(['wide',1.2,'jelly-high'],['offer',1.6,'jelly-chord']); // a shake makes it brighter
    yield* toLight(s,lamp);
    yield* s.act(['crouch',1.5]);
    s.hold();
    s.world.nightLight=lamp;
    lamp.held=false;
    lamp.lit=true;
    yield* s.act(['gaze',3.5,'hum']);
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
      yield* s.stash(['matchbox',.8]);
      yield* s.act(['ready',1],['gaze',2.5]);
      yield* s.stash();
    }
    yield* s.act(['sit',2],['gaze',5,'sigh'],['gaze',4,'hum']);
  },
  // Once in a long while. The ball goes up in the palm, the radio comes out, and a crab drops by.
  *disco(s,lamp) {
    yield* fetch(s,lamp,['disco-ball',1.2]);
    yield* s.act(['crouch',1.5]);
    s.hold();
    lamp.held=false;
    lamp.lift=0;
    yield* fetch(s,lamp,['spool',.8]);
    yield* s.act(['crouch',2],['reach',2]);
    yield s.to(lamp,{lift:1},6);
    yield* s.act(['reach',2],['gaze',2,'huh']);
    yield* s.stash(['radio',.95]);
    yield* s.go(352,388,1);
    yield* s.act(['crouch',1.4]);
    s.hold();
    const radio=s.add('radio',382,386,{s:.95,shadow:true});
    yield* s.act(['reach',1.4,'radio-tune'],['listen',1.8,'radio-static'],['reach',1.2,'radio-tune']);
    lamp.lit=true;
    s.play('magic');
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
    s.hold(['radio',.95]);
    yield* s.stash();
    yield* toLight(s,lamp);
    yield* s.act(['sit',3],['gaze',5,'hum'],['gaze',3,'sigh']);
  },
};

function drawNightLight(ctx,world,time,visible=()=>true) {
  const lamp=world.nightLight, p=lamp && nightProp(lamp.kind);
  if(!p || lamp.held || !visible(nightFoot(lamp).y)) return;
  const {x,y}=nightPosition(lamp), size=nightSize(lamp);
  if(lamp.kind==='battery') {
    const local=torchGeometry(lamp,{x:0,y:0}),torch=torchGeometry(lamp);
    castShadow(ctx,'night battery '+torch.way+' '+torch.aim.toFixed(2),pen=>
      drawProp(pen,'flashlight',local.x,local.y,local.scale,local.angle),x,y,{level:nightFoot(lamp).y});
    drawProp(ctx,'flashlight',torch.x,torch.y,torch.scale,torch.angle);
    return;
  }
  if(lamp.kind==='disco' && lamp.lift>0) {
    const [px,py]=palmPoint(246,240);
    ctx.save();ctx.strokeStyle='#a99772';ctx.lineWidth=.75;
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y-32);ctx.stroke();ctx.restore();
  }
  castShadow(ctx,'night '+lamp.kind+(lamp.own ? ' own' : ''),pen=>drawStanding(pen,{p,x:0,y:0,s:size}),x,y,{level:nightFoot(lamp).y});
  drawStanding(ctx,{p,x,y,s:size});
}

// Every light burning tonight, as the dark (lighting.js), the shadows and the lit sides of things
// (shadows.js) need it: where the flame is, the sand under it, how far it reaches, its color and how
// strong it is now. A fire is wide, warm and never still, and grows when it flares; rain damps it. A
// lantern behind its glass only breathes. The flashlight is cool, white and perfectly steady. The main
// light comes first in the list.
const nightLook={sticks:[370,[255,160,78],.95],matches:[340,[255,164,84],.92],gas:[360,[255,170,92],.94],
  lantern:[300,[255,196,120],.88],battery:[250,[222,236,255],.92],jar:[230,[112,228,206],.74],disco:[200,[228,224,250],.3]};
// What each one does to the color of the things it falls on.
const nightTint={battery:'168,204,255',jar:'96,232,206',disco:'214,208,255'};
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
function nightLights(world,darkness,time,weather) {
  const lights=[], night=ease((darkness-.12)/.5);
  if(night<.02) return lights;
  const lamp=world.nightLight;
  if(lamp?.lit && !lamp.held) {
    if(lamp.kind==='plankton') {
      for(let i=0;i<glowingShallows.length-1;i++) {
        const [ax,ay]=glowingShallows[i], [bx,by]=glowingShallows[i+1];
        lights.push({x:(ax+bx)/2,y:(ay+by)/2+9,ground:(ay+by)/2+9,reach:150,color:[96,232,214],tint:'96,232,214',
          strength:.46*night*(.8+.2*Math.sin(time*.8+i*1.7))});
      }
    } else if(nightLook[lamp.kind]) {
      const [reach,color,strength]=nightLook[lamp.kind], {x,y}=nightPosition(lamp), fire=fireKinds.includes(lamp.kind);
      const flare=lamp.flare ?? 0, own=lamp.kind==='lantern' && lamp.own ? .92 : 1, ground=nightFoot(lamp).y;
      const flicker=fire ? fireFlicker(time) : lamp.kind==='lantern' ? .97+.03*Math.sin(time*5.1) : 1;
      const torch=lamp.kind==='battery' ? torchGeometry(lamp) : null;
      lights.push({x:torch?.lens.x ?? x,y:torch?.lens.y ?? y-12,ground,reach:reach*own*(1+flare*.4)*(fire ? .9+.1*flicker : 1),color,fire,tint:nightTint[lamp.kind],
        strength:Math.min(.98,strength*own*flicker*(1+flare*.2))*night*(fire ? 1-.35*(weather?.rain ?? 0) : 1)});
      if(lamp.kind==='battery') {
        // The beam opens as it goes and lights whatever stands in its way.
        const {way,aim,lens}=torch;
        for(const [far,wide,bright] of [[95,150,.85],[200,200,.8],[320,230,.66]])
          lights.push({x:lens.x+way*far*Math.cos(aim),y:ground-34+far*Math.sin(aim)*.5,ground:ground-10+far*Math.sin(aim)*.4,
            reach:wide,color,tint:nightTint.battery,strength:bright*night});
      }
      if(lamp.kind==='disco') for(const {x:bx,y:by,color:tint,strength:bright} of discoBeams(time))
        lights.push({x:bx,y:by-10,ground:by,reach:104,color:tint,tint:tint.join(),strength:bright*night});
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

// part 'light' leaves out the flames and 'flames' draws only them, so each can be laid down on its own.
function drawNightGlow(ctx,world,darkness,time,weather,part) {
  const lamp=world.nightLight;
  if(!lamp?.lit || lamp.held) return;
  const night=ease((darkness-.12)/.5);
  const {x,y}=nightPosition(lamp), kind=lamp.kind, fire=fireKinds.includes(kind), flare=lamp.flare ?? 0;
  if(part==='flames') {
    if(fire) drawProp(ctx,'fire',x,y-3,(.85+.035*Math.sin(time*5))*(1+flare*.6),0,1-.4*(weather?.rain ?? 0),time*11);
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
    glow(0,0,rx,'rgba('+light.color+','+(fire ? .3 : .24)*light.strength+')');
    ctx.restore();
    glow(light.x,light.y,(fire ? 52 : 34)*shimmer*(1+flare*.5),'rgba('+color+','+.34*night+')');
    if(kind!=='disco') shimmerOnWater(ctx,light.x,ground,light,time);
  }
  glow(light?.x ?? x,light?.y ?? y-12,fire ? 13 : 11,'rgba('+color+','+.5*night+')');
  if(fire && part!=='light') {
    ctx.globalCompositeOperation='source-over';
    drawProp(ctx,'fire',x,y-3,(.85+.035*Math.sin(time*5))*(1+flare*.6),0,1-.4*(weather?.rain ?? 0),time*11);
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
      ctx.beginPath();
      ctx.moveTo(x-uy*2+ux*9,fromY+ux*2+uy*9);ctx.lineTo(toX-uy*wide,toY+ux*wide);
      ctx.lineTo(toX+uy*wide,toY-ux*wide);ctx.lineTo(x+uy*2+ux*9,fromY-ux*2+uy*9);
      ctx.closePath();ctx.fill();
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

// A fire, a lantern or a flashlight at night throws shadows away from itself. This hands the shadow code a light
// where the flame is, fading in as the sun goes and out again at dawn. Its flicker moves the shadows' depth.
function nightShade(world,clock,time=0,weather) {
  const lamp=world.nightLight;
  if(!lamp?.lit || lamp.held || !['sticks','matches','gas','lantern','battery'].includes(lamp.kind)) return clock;
  const night=ease((clock.darkness-.35)/.4);
  if(night<.02) return clock;
  const light=nightLights(world,clock.darkness,time,weather)[0];
  if(!light) return clock;
  return {...clock,point:{x:light.x,y:light.ground,reach:Math.min(330,light.reach*1.1),
    strength:(fireKinds.includes(lamp.kind) ? .5 : .42)*light.strength/Math.max(.01,ease((clock.darkness-.12)/.5)),weight:night}};
}

// What lights the sides of things now: a low sun warmly, the moon coolly, or nothing in the middle of
// the day when the light comes from straight above.
function skyEdgeLight(clock,weather) {
  const clear=(1-.45*(weather?.passing ?? 0))*(1-.9*(weather?.rain ?? 0));
  const sun=clock.dusk*.34*clear, moon=clock.moonlight*.2*clear;
  return sun>moon ? {x:clock.lightX,color:[255,174,108],strength:sun} : {x:clock.moonX,color:[176,200,255],strength:moon};
}

// Only at a natural break. In particular, nothing in this routine wakes him up. The housewarming
// keeps its own fire, and uses this one if it is already burning.
for(const [title,activity] of pastimes) {
  if(title==='Housewarming') continue;
  const play=activity.play;
  activity.play=function*(s) {
    yield* eveningChore(s,title==='A quiet while' ? 360 : minutesFor(title,s.pace)*60);
    yield* play(s);
  };
}
