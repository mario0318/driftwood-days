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
// In front of the trunk and the treasure, clear of the collection and of the path to the hut.
const nightSpot={x:424,y:384};
// The mirror ball is set down under the palm before it goes up.
const discoFoot={x:318,y:390};
const nightProp=kind=>fireKinds.includes(kind) ? 'fire-ring' :
  ({lantern:'lamp',battery:'flashlight',jar:'light-jar',disco:'disco-ball'})[kind];
const nightSize=lamp=>lamp.kind==='lantern' ? (lamp.own ? .85 : 1.15) : lamp.kind==='disco' ? 1.2 : 1;
const nightFoot=kind=>kind==='disco' ? discoFoot : nightSpot;

function nightPosition(lamp) {
  const foot=nightFoot(lamp.kind);
  if(lamp.kind!=='disco') return foot;
  const [px,py]=palmPoint(246,240), lift=lamp.lift ?? 0;
  return {x:foot.x+(px+16-foot.x)*lift,y:foot.y+(py+68-foot.y)*lift};
}

function eveningDarkness(s) {
  return Number.isFinite(s.skyHour) ? islandClock(s.t,s.skyHour).darkness : s.darkness;
}

// Where he stands to tend it.
function* toLight(s,kind='sticks') {
  // Far enough back that his feet stay out of the stone ring.
  const {x}=nightFoot(kind);
  yield* s.go(x-40,390,1);
}
function* fetch(s,kind,...items) {
  yield* s.stash(...items);
  yield* toLight(s,kind);
}

// What tonight is going to be. The dice are the scene's own, so a scene picked up again chooses the same.
function pickNight(s,now) {
  const world=s.world, last=world.lastNightMethod, wet=(s.rain ?? 0)>.2;
  // The first mirror ball can come ten days after his first evening, and then not for another month.
  if(!world.nextDisco) world.nextDisco=now+10*86400000;
  if(!wet && now>=world.nextDisco && s.chance(.12)) {
    world.nextDisco=now+30*86400000;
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
  yield* toLight(s,old.kind);
  if(old.kind==='disco' && old.lift) {
    s.hold(['spool',.8]);
    s.strike('reach');
    yield s.to(old,{lift:0},5);
    yield* fetch(s,old.kind);
  }
  if(fireKinds.includes(old.kind)) {
    yield* fetch(s,old.kind,['bucket',.85]);
    yield* s.act(['offer',1.8,'pour']);
    old.lit=false;
    yield* fetch(s,old.kind);
  } else {
    yield* s.act(['crouch',1.4]);
    old.lit=false;
  }
  yield* s.act(['crouch',1.5]);
  old.held=true;
  s.hold([nightProp(old.kind),nightSize(old)]);
  if(old.own) {
    // His own lamp goes back on the crate.
    yield* s.go(496,354,1);
    yield* s.act(['reach',1.6]);
    s.hold();
    s.world.nightLight=null;
    yield* s.act(['ready',1]);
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
  yield* fetch(s,lamp.kind,['fire-ring',1]);
  yield* s.act(['crouch',1.5]);
  s.hold();
  lamp.held=false;
  if(s.chance(.3)) {
    yield* s.go(s.between(560,700),392,1);
    yield* s.act(['scan',2],['crouch',1.8,'wood-drag']);
    s.hold(['kindling',.65]);
    yield* s.act(['ready',1]);
    yield* toLight(s,lamp.kind);
  } else yield* fetch(s,lamp.kind,['kindling',.65]);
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
  yield* s.act(['scan',s.to(ufo,{x:nightSpot.x+6,y:nightSpot.y-172},9)]);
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
    yield* fetch(s,'sticks',['fire-drill',.8]);
    const tries=s.choose([1,2,2,3,4]);
    for(let i=0;i<tries;i++)
      yield* s.act(['strike',3.5,'sand-scratch'],['crouch',1.6,i ? 'blow' : ''],['ponder',1.4,i===tries-1 ? 'sigh' : 'huh']);
    if(tries>=3 && s.chance(.15)) return yield* fromAbove(s,lamp);
    if(tries>=3 && s.chance(.5)) {
      // He gives up on the drill and gets the matches.
      yield* s.act(['ready',1.5,'grumble']);
      yield* fetch(s,'sticks',['matchbox',.8]);
      yield* s.act(['strike',1.6],['crouch',1.5]);
    } else yield* s.act(['strike',3,'sand-scratch'],['crouch',2,'blow']);
    yield* catchFire(s,lamp);
  },
  *matches(s,lamp) {
    yield* layFire(s,lamp);
    yield* fetch(s,'matches',['matchbox',.8]);
    const duds=s.choose([0,1,1,2]);
    for(let i=0;i<duds;i++) yield* s.act(['strike',1.4],['offer',1,'fizz'],['ponder',1.6,i ? 'grumble' : 'huh']);
    yield* s.act(['strike',1.4],['crouch',1.8]);
    // Some nights it only smoulders until he blows on it.
    if(s.chance(.4)) yield* s.act(['crouch',1.6,'blow'],['ponder',1],['crouch',1.6,'blow']);
    yield* catchFire(s,lamp);
  },
  *gas(s,lamp) {
    yield* layFire(s,lamp);
    yield* fetch(s,'gas',['fuel-can',.8]);
    const generous=s.chance(.35);
    yield* s.act(['offer',generous ? 3.4 : 2,'pour'],['crouch',1.5]);
    // He puts the fuel away before bringing a match anywhere near the wood.
    yield* fetch(s,'gas',['matchbox',.8]);
    yield* s.act(['strike',1.6],['crouch',1.2]);
    if(generous) {
      lamp.lit=true;
      lamp.flare=1;
      s.play('whoosh');
      s.to(lamp,{flare:0},4);
      yield* s.go(nightSpot.x-62,392,1,1.4);
      yield* s.act(['wide',1.6,'gasp'],['ready',1.4],['wide',1.4,'laugh']);
      yield* toLight(s,'gas');
    }
    yield* catchFire(s,lamp);
  },
  *lantern(s,lamp) {
    if(lamp.own) {
      // The lamp he dug up, from its place on the crate.
      yield* s.go(496,354,1);
      yield* s.act(['reach',1.6]);
      s.hold(['lamp',.85]);
      yield* s.act(['ready',1]);
      yield* toLight(s,'lantern');
    } else yield* fetch(s,'lantern',['lamp',1.15]);
    yield* s.act(['crouch',1.5]);
    s.hold();
    lamp.held=false;
    if(s.chance(.35)) {
      // It is dry.
      yield* s.act(['crouch',1.2],['ponder',1.6,'huh']);
      yield* fetch(s,'lantern',['fuel-can',.8]);
      yield* s.act(['crouch',1],['offer',2.4,'pour']);
    }
    yield* fetch(s,'lantern',['matchbox',.8]);
    if(s.chance(.4)) yield* s.act(['crouch',2],['reach',1.6],['ponder',1.2]); // the wick wants trimming
    yield* s.act(['strike',1.4],['crouch',1.6]);
    lamp.lit=true;
    yield* s.act(['offer',2],['gaze',2.5,'hum']);
  },
  *battery(s,lamp) {
    yield* fetch(s,'battery',['flashlight',.9]);
    yield* s.act(['strike',1.4],['ponder',2.2,'huh']);
    yield* s.act(['crouch',1.2]);
    s.hold();
    lamp.held=false;
    yield* fetch(s,'battery',['batteries',.65]);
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
    yield* fetch(s,'jar',['light-jar',1]);
    yield* s.go(690,390,1);
    yield* s.act(['crouch',3,'pour'],['offer',3],['ponder',2.5]);
    if(s.chance(.4)) yield* s.act(['wide',1.2,'jelly-high'],['offer',1.6,'jelly-chord']); // a shake makes it brighter
    yield* toLight(s,'jar');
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
    yield* fetch(s,'disco',['disco-ball',1.2]);
    yield* s.act(['crouch',1.5]);
    s.hold();
    lamp.held=false;
    lamp.lift=0;
    yield* fetch(s,'disco',['spool',.8]);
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
    yield* toLight(s,'disco');
    yield* s.act(['sit',3],['gaze',5,'hum'],['gaze',3,'sigh']);
  },
};

function drawNightLight(ctx,world,time,visible=()=>true) {
  const lamp=world.nightLight, p=lamp && nightProp(lamp.kind);
  if(!p || lamp.held || !visible(nightFoot(lamp.kind).y)) return;
  const {x,y}=nightPosition(lamp), size=nightSize(lamp);
  if(lamp.kind==='disco' && lamp.lift>0) {
    const [px,py]=palmPoint(246,240);
    ctx.save();ctx.strokeStyle='#a99772';ctx.lineWidth=.75;
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y-32);ctx.stroke();ctx.restore();
  }
  castShadow(ctx,'night '+lamp.kind+(lamp.own ? ' own' : ''),pen=>drawStanding(pen,{p,x:0,y:0,s:size}),x,y,{level:nightFoot(lamp.kind).y});
  drawStanding(ctx,{p,x,y,s:size});
}

// The front edge of the sand on the right, where the shallows glow.
const glowingShallows=[[878,362],[888,376],[785,382],[736,386],[660,394],[601,398],[560,399]];

function drawNightGlow(ctx,world,darkness,time,weather) {
  const lamp=world.nightLight;
  if(!lamp?.lit || lamp.held) return;
  const night=ease((darkness-.12)/.5);
  const {x,y}=nightPosition(lamp), kind=lamp.kind, fire=fireKinds.includes(kind), flare=lamp.flare ?? 0;
  ctx.save();
  ctx.globalCompositeOperation='screen';
  const shimmer=.94+.06*Math.sin(time*3.1)*Math.sin(time*1.7);
  if(kind==='plankton') {
    for(let i=0;i<glowingShallows.length-1;i++) for(let j=0;j<6;j++) {
      const [ax,ay]=glowingShallows[i], [bx,by]=glowingShallows[i+1], k=(j+.5)/6;
      const pulse=.55+.45*Math.sin(time*(.7+((i*4+j)%5)*.13)+i*1.7+j*2.3);
      glow(ax+(bx-ax)*k,ay+(by-ay)*k+9+4*Math.sin(i*3+j),13+7*pulse,'rgba(96,232,214,'+.6*night*pulse+')');
    }
    ctx.restore();
    return;
  }
  const color=kind==='jar' ? '104,220,200' : kind==='battery' ? '238,230,190' : kind==='disco' ? '226,222,240' : '255,180,85';
  glow(x,y-12,(fire ? 105 : kind==='disco' ? 44 : 78)*shimmer*(1+flare*.8),'rgba('+color+','+.38*night+')');
  glow(x,y-12,18,'rgba('+color+','+.55*night+')');
  if(fire) {
    ctx.globalCompositeOperation='source-over';
    drawProp(ctx,'fire',x,y-3,(.85+.035*Math.sin(time*5))*(1+flare*.6),0,1-.4*(weather?.rain ?? 0),time*11);
  }
  if(kind==='battery') {
    ctx.translate(x+8,y-6);
    ctx.rotate(lamp.aim ?? 0);
    const beam=ctx.createLinearGradient(0,0,130,0);
    beam.addColorStop(0,'rgba(255,237,180,'+.18*night+')');
    beam.addColorStop(1,'rgba(255,237,180,0)');
    ctx.fillStyle=beam;
    ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(130,-18);ctx.lineTo(130,20);ctx.lineTo(0,3);ctx.closePath();ctx.fill();
  }
  if(kind==='disco') {
    // Glints on the ball itself, turning with it.
    for(let i=0;i<5;i++) {
      const turn=time*.9+i*1.26, side=Math.sin(turn);
      if(Math.cos(turn)>0) glow(x+side*10,y-26+(i%3-1)*7,2.2,'rgba(255,255,255,'+.8*night*Math.cos(turn)+')');
    }
    // And the spots they throw on the sand.
    ctx.beginPath();polygon(ctx,sand);ctx.clip();
    for(let i=0;i<26;i++) {
      const phase=time*.35+i*2.4, radius=30+(i%6)*34;
      glow(x+Math.cos(phase)*radius,discoFoot.y-4+Math.sin(phase)*radius*.22,7,
        'rgba('+['226,160,232','140,214,222','240,214,128','255,255,255'][i%4]+','+.58*night+')');
    }
  }
  ctx.restore();
}

// A fire or a lantern at night throws shadows away from itself. This hands the shadow code a light
// where the flame is, fading in as the sun goes and out again at dawn.
function nightShade(world,clock) {
  const lamp=world.nightLight;
  if(!lamp?.lit || lamp.held || !['sticks','matches','gas','lantern'].includes(lamp.kind)) return clock;
  const night=ease((clock.darkness-.35)/.4);
  if(night<.02) return clock;
  return {...clock,lightX:mix(clock.lightX,nightPosition(lamp).x,night),
    moonlight:Math.max(clock.moonlight,(fireKinds.includes(lamp.kind) ? .8 : .55)*night),moonHeight:.25};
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
