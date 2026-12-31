'use strict';

// What he gathers, where he keeps it, and the quiet time between one story and the next.
// A new piece turns up every couple of days, counted on the real clock. It is all kept behind the palm,
// and he fetches a piece out when he feels like it and takes it back again, so nothing lies about.
// Whole numbers, because only those are kept.

const hours=count=>Math.round(count*36e5);
const laterBy=count=>Date.now()+hours(count);
const campGap=random=>hours(30+random()*40);
const costumeGap=random=>hours(36+random()*40);
const hutGap=random=>hours(16+random()*14);

// "at" is where a piece stands on the sand. Each part is [object, across, up, size, angle], measured
// from its underside. "on" puts it on top of another piece.
const camp={
  shells:   {at:[326,366],carry:['shell',.7],how:'dig',parts:[['shell',-13,0,.5,-.3],['shell',13,-2,.46,.35],['shell',0,2,.72,0]]},
  coconuts: {at:[288,359],carry:['coconut',.85],how:'tide',parts:[['coconut',-8,0,.8,.4],['coconut',7,1,.85,-.5],['coconut',0,-9,.78,1.2]]},
  stones:   {at:[346,338],carry:['pebble',1],how:'dig',parts:[['pebble',0,0,1.1,0],['pebble',1,-12,.82,.1],['pebble',-1,-21,.55,-.12]]},
  bottles:  {at:[664,363],carry:['bottle',.85],how:'tide',parts:[['bottle',-11,0,.72,-.06],['bottle',0,2,.9,.04],['bottle',11,0,.66,.1]]},
  boot:     {at:[474,365],carry:['boot',1],how:'tide',parts:[['shamrock',-3,-11,1.15,-.1],['shamrock',1,-12,.95,.28],['boot',0,0,1.1,0]]},
  stool:    {at:[494,370],carry:['stool',.8],how:'tide',parts:[['stool',0,0,.82,0]]},
  sign:     {at:[700,352],carry:['sign',.9],how:'tide',parts:[['sign',0,2,1.1,-.05]]},
  crate:    {at:[519,342],carry:['crate',.82],how:'tide',heavy:true,parts:[['crate',0,0,.82,0]]},
  books:    {at:[548,366],carry:['book',.85],how:'tide',parts:[['book',0,0,.8,0],['book',1,-7,.72,.06]]},
  lamp:     {at:[513,342],on:'crate',carry:['lamp',.9],how:'dig',parts:[['lamp',0,0,.9,0]]},
  friend:   {at:[494,370],on:'stool',carry:['coconut',1],how:'make',parts:[['coconut',0,0,1,.1],['straw-hat',0,-8,.9,-.06]]},
  flag:     {at:[684,341],carry:['flag',1.1],how:'tide',parts:[['flag',0,3,1.35,.04]]},
  kite:     {at:[352,150],how:'sky',parts:[['kite',0,0,.95,.5]]},
  star:     {at:[346,338],on:'stones',carry:['star',.9],how:'dig',parts:[['star',0,0,.72,.05]]},
};
// How far above the sand the top of a piece is, for whatever stands on it.
const campTops={crate:28,stool:22,stones:27};

const campIsOut=(world,id)=>id==='kite' && Boolean(world.finds?.includes(id));

function drawStanding(ctx,{p,x:px,y:py,s=1,a=0}) {
  const art=paintedObjects.get(p);
  drawProp(ctx,p,px,py-(art ? art.displayHeight*(1-art.anchorY)*Math.abs(s) : 0),s,a,1,0);
}

// Everything he owns is behind the palm until he gets it out (setOut). Only the kite is out of reach.
function drawCamp(ctx,world,visible=()=>true) {
  if(!campIsOut(world,'kite') || !visible(0)) return;
  const {at:[px,py],parts:[[p,,,size,a]]}=camp.kite;
  // Up in the leaves it goes with them.
  if(palmPose.lean || palmPose.flutter) {
    const [dx,dy]=palmSway(px,py);
    drawStanding(ctx,{p,x:px+dx,y:py+dy,s:size,a});
    return;
  }
  drawStill(ctx,'camp kite',pen=>drawStanding(pen,{p,x:px,y:py,s:size,a}),[px-80,py-130,160,160]);
}

const stillToFind=world=>Object.keys(camp).filter(id=>!world.finds.includes(id) && (!camp[id].on || world.finds.includes(camp[id].on)));
const findIsDue=world=>stillToFind(world).length>0 && Date.now()>=world.nextFind;
const partyIsDue=world=>!world.party && stillToFind(world).length===0 && Date.now()>=world.nextFind;

// Behind the palm and back ------------------------------------------------------

// Where the bushes really do cover each big thing, measured against the painting: [x, lowest edge,
// how far that edge is below the middle of the object, tilt]. Nothing is ever lowered into the ground.
const behindBushes={'jet-engine':[182,348,10.7,.1],satellite:[148,348,12,-.05],crate:[158,349,.7,0],
  'crate-open':[158,347,.7,0],vanity:[198,351,.7,0],trunk:[158,349,.7,0]};

// The way in and out is round the back of the bush, on the strip of sand between its last leaf and the water. A thing
// has to be up there before its near side comes to the leaves, and only behind them does it come down to its place.
const share=x=>Math.max(0,Math.min(1,x));
// Before that he passes in front of the treasure sack (keepsakes), so he starts to climb only on this side of it.
const pastBush={leaf:290,base:339,feet:340,sack:360};
function behindTheBush(x,foot,rest) {
  return pastBush.base-foot+ease(share((232-x)/30))*(rest-pastBush.base);
}

// The checks that only play the scripts load no paintings.
const paintingOf=p=>typeof paintedObjects==='undefined' ? null : paintedObjects.get(p);
// How far from the middle of a thing he stands so that his feet stay out of it. "side" is where he stands, 1 is right of it.
function roomBeside({p,s=1},side=-1,foot=26) {
  const art=paintingOf(p), wide=art ? art.displayWidth*(side>0 ? 1-art.anchorX : art.anchorX) : 10;
  return wide*Math.abs(s)+foot;
}

// Round to the side of a big thing. While it stands nearer to us than he does, he passes behind it.
function* goRound(s,thing,...where) {
  thing.layer=thing.y>Math.max(s.y,where[1])+2 ? undefined : 'back';
  yield* s.go(...where);
  thing.layer='back';
}
// He sets his hands against it: up on a tall thing, down at the side of a low one.
const pushPose=({p,s=1})=>(paintingOf(p)?.displayHeight ?? 0)*Math.abs(s)>50 ? 'reach' : 'bend-deep';

// Pushed along the sand and in behind the leaves.
function* stow(s,thing) {
  const [px,base,foot,tilt]=behindBushes[thing.p], level=thing.y, lean=thing.a, edge=roomBeside(thing,1,0), low=pushPose(thing)!=='reach', gap=edge+haulReach(low);
  yield* goRound(s,thing,Math.min(780,thing.x+gap),Math.min(ground,Math.max(350,thing.y)),-1);
  yield* s.act([haulPoses[low ? 'low' : 'tall'][0],.5,'strain']);
  s.play('wood-drag');
  const from=thing.x, near=pastBush.leaf+edge, his=[s.x,s.y];
  // Behind his light and not through it: by then it is up there already.
  const lamp=s.world.nightLight, light=lamp && !lamp.held && !['moon','plankton','disco'].includes(lamp.kind) ? nightFoot(lamp).x+edge+36 : 0;
  const up=light>near && light<from+edge+36 ? Math.min(light,from-20) : near;
  yield* s.haul(thing,px+gap,pastBush.feet,edge,low,()=>{
    const p=ease(share((from-thing.x)/Math.max(1,from-up)));
    // Down the beach first, and up from beside the sack.
    const climb=ease(share((352-thing.x)/Math.max(1,352-near)));
    thing.y=mix(mix(level,Math.min(level,360-foot),p),behindTheBush(thing.x,foot,base),climb);
    thing.a=mix(lean,tilt,p);
    thing.behind=thing.x<near;
    thing.shadow=thing.x>226;
  },x=>mix(mix(his[1],Math.min(his[1],361),share((his[0]-x)/Math.max(1,his[0]-(up>near ? up+gap : pastBush.sack)))),pastBush.feet,ease(share((pastBush.sack-x)/50))));
  s.play('palm-rustle');
  // Round the back with it, and out again with nothing.
  s.to(thing,{x:px,o:0},1.4);
  yield* s.go(palmStash.x,palmStash.y,1);
  s.hidden=true;
  yield .9;
  s.remove(thing);
  s.hidden=false;
}

// He comes out backwards with a rope over his fists, heaving it after him, and unties it when it stands where he wants it.
function* bringOut(s,p,px,py,size) {
  const [from,base,foot,tilt]=behindBushes[p];
  yield* s.go(palmStash.x,palmStash.y);
  s.hidden=true;
  s.play('palm-rustle');
  const thing=s.add(p,from,base-foot,{s:size,a:tilt,o:0,layer:'back',behind:true});
  yield s.to(thing,{o:1},1.4);
  s.hidden=false;
  const edge=roomBeside(thing,1,0)+pullRope.long, low=pushPose(thing)!=='reach', gap=edge+haulReach(low,1,true);
  s.rope={thing,side:1};
  yield* s.go(from+gap,pastBush.feet,-1,.6);
  yield* s.act([haulPoses.pull[1],.7,'strain']);
  s.play('wood-drag');
  const out=px-26, his=[px+gap,Math.max(361,Math.min(ground,py+6))];
  yield* s.haul(thing,...his,edge,low,()=>{
    const p=ease(share((thing.x-out)/26));
    thing.y=mix(behindTheBush(thing.x,foot,base),py,p);
    thing.a=tilt*(1-ease(share((thing.x-from)/40)));
    thing.behind=thing.x<out+13;
    thing.shadow=thing.x>226;
  },x=>mix(pastBush.feet,his[1],ease(share((x-306)/50))));
  Object.assign(thing,{x:px,y:py,a:0,behind:false,shadow:true,deep:true});
  yield* s.act([haulPoses.pull[1],.4],['ready',.8,'sigh']);
  yield* s.go(px+edge-pullRope.long+22,his[1],-1,.7);
  yield* s.act(['bend-deep',.9,'rope-creak']);
  s.rope=null;
  s.hold(['spool',propSize.spool]);
  yield* s.act(['ready',.8]);
  return thing;
}

// No bush hides a piano. It comes apart from the lid down, and he carries the boards away.
const pianoParts=[.76,.5,.26,0];
const boardsInHand=[['board',.95,-.1],['board',.95,.05,[-2,-4]]];
function* hammering(s,blows) {
  for(let i=0;i<blows;i++) yield* s.act(['raise',.7],['strike',.5,'hammer'],['ready',s.between(.3,1)]);
}
function* takeApart(s,piano) {
  const side=Math.max(130,piano.x-56);
  yield* s.stash(['hammer',propSize.hammer]);
  for(const [i,left] of pianoParts.entries()) {
    yield* s.go(side,ground,1,.7);
    if(i) {
      yield* s.act(['crouch',1]);
      s.remove(s.tool);
      s.hold(['hammer',propSize.hammer]);
      yield* s.act(['ready',.8]);
    }
    yield* hammering(s,3);
    const last=!left;
    s.hold();
    if(!last) s.tool=s.add('hammer',side+14,389,{s:propSize.hammer,a:1.5,shadow:true});
    yield* s.act(['reach',1.2,'strain']);
    if(last) s.remove(piano);
    else piano.keep=left;
    s.play('wood-drag');
    s.hold(...boardsInHand,...(last ? [['hammer',propSize.hammer,.72,[0,-11]]] : []));
    yield* s.act(['offer',1.2],['ready',1]);
    yield* s.stash();
    yield .8;
  }
}
// And back together again, for the one night he needs it.
function* putTogether(s,px,py,size) {
  const side=px-56, piano=s.add('piano',px,py,{s:size,layer:'back',o:0,keep:0});
  for(const [i,left] of [...pianoParts.slice(0,3).reverse(),undefined].entries()) {
    yield* s.stash(...boardsInHand,...(i ? [] : [['hammer',propSize.hammer,.72,[0,-11]]]));
    yield* s.go(side,ground,1,.7);
    yield* s.act(['crouch',1.2,'wood-thump']);
    if(s.tool) s.remove(s.tool);
    s.hold(['hammer',propSize.hammer]);
    Object.assign(piano,{keep:left,o:1,shadow:true});
    yield* s.act(['ready',.8]);
    yield* hammering(s,3);
    if(left) {
      yield* s.act(['crouch',.9]);
      s.hold();
      s.tool=s.add('hammer',side+14,389,{s:propSize.hammer,a:1.5,shadow:true});
    }
  }
  yield* s.stash();
  return piano;
}

// Nothing he used gets left for the sea. He walks over, picks it up and puts it away.
const heavyThings=new Set(['piano','jet-engine','satellite']);
const longThings=new Set(['plank','flagpole','flag','sign','rod','stool']);
function* tidyUp(s) {
  const source=new Map(s.leftovers.map(prop=>[
    s.add(prop.p,prop.x,prop.y,{s:prop.s,a:prop.a,shadow:true,layer:'back'}),prop,
  ]));
  const things=[...source.keys()];
  const putAway=thing=>s.leftovers.splice(s.leftovers.indexOf(source.get(thing)),1);
  if(!things.length) return;
  // He goes round what he has not picked up yet.
  const around=()=>{s.standing=lyingThings([...source.keys()].filter(thing=>s.leftovers.includes(source.get(thing)) && !taken.has(thing)));}, taken=new Set();
  around();
  yield s.between(3,7)*Math.max(.5,s.pace);
  // A sandcastle belongs to the tide. He sits down and sees it off.
  for(const castle of things.filter(({p})=>p==='castle')) {
    const base=castle.y+5;
    yield* s.go(Math.max(130,Math.min(760,castle.x-58)));
    yield* s.act(['ready',.8],['crouch',.7],['sit',5*s.pace]);
    castle.clip=base;
    castle.shadow=false;
    s.play('sand-crumble');
    const slide=s.to(castle,{y:castle.y+44,s:castle.s*.86},26*Math.max(.4,s.pace)+8);
    for(let i=0;i<3;i++) {yield slide/3;s.play(i<2 ? 'sand-crumble' : 'sigh');}
    s.remove(castle);
    putAway(castle);
    around();
    yield* s.act(['ready',.7],['scan',2.4],['ready',1]);
  }
  for(const big of things.filter(({p})=>heavyThings.has(p))) {
    if(big.p==='piano') {
      yield* lastSong(s,big);
      yield* takeApart(s,big);
    } else yield* stow(s,big);
    putAway(big);
    around();
  }
  const loose=things.filter(({p})=>p!=='castle' && !heavyThings.has(p));
  while(loose.length) {
    const armful=[];
    while(loose.length && armful.length<3) {
      loose.sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x));
      const next=loose.findIndex(({p})=>!armful.length || !longThings.has(p));
      if(next<0) break;
      const [thing]=loose.splice(next,1), side=thing.x>s.x ? 1 : -1;
      yield* s.go(Math.max(110,Math.min(780,thing.x-side*22)),ground,side,.8);
      yield* s.act(['crouch',1.1]);
      s.remove(thing);
      taken.add(thing);
      around();
      armful.push(thing);
      const riding=armful.length-1;
      s.hold(...armful.map(({p,s:size},i)=>i ? [p,Math.abs(size)*.85,0,[i*4-5,-9*i]] : [p,Math.abs(size),0]));
      s.play(riding ? 'shell-rattle' : 'paper');
      yield* s.act(['offer',1.2,s.chance(.3) ? 'hum' : ''],['ready',.5]);
    }
    yield* s.stash();
    for(const thing of armful) putAway(thing);
    yield 1;
  }
  s.standing=[];
}

function* lastSong(s,piano) {
  yield* s.go(Math.max(130,piano.x-44));
  yield* s.act(['ready',1.5],['reach',.6,'piano-key'],['listen',1.6],['ready',.8]);
  for(let i=0;i<7;i++) yield* s.act(['reach',s.between(.8,1.8),i%3===2 ? 'piano-run' : 'piano-key'],['ready',s.between(.4,1.2)]);
  yield* s.act(['wide',1.4,'sigh'],['wave',1.4],['ready',1]);
}

// A quiet while -------------------------------------------------------------------

// Most of his life. The ways to spend it that keep his hands busy are in quiet-time.js.
const idling={
  // A nap. He lies down where he is, shuts his eyes and is gone.
  *lieDown(s,seconds) {
    const spot=[bedside(s,s.between(430,640)),s.between(383,388)], home=underRoof(s,seconds+30);
    if(home) yield* thinksOfHome(s);
    if(home) yield* intoBed(s);
    else yield* s.go(...spot,1,.75);
    yield* bedtimeStretch(s,['ready',.8],['high',1.6,'yawn'],['crouch',.6],['sit',.8]);
    s.lying={pose:s.choose(['belly','chest'])};
    yield 1.2;
    yield* asleepFor(s,seconds);
    s.lying=null;
    yield* s.act(['sit',3,'yawn'],['crouch',.8],['ready',1.2]);
    if(home) yield* outOfTheHut(s);
  },
  *walkTheBeach(s,seconds) {
    const until=s.t+seconds*.8;
    let side=s.x<450 ? 1 : -1;
    do {
      yield* s.go(side>0 ? s.between(600,740) : s.between(320,420),s.between(378,391),side,.55);
      yield* s.act(['ready',s.between(5,11)*Math.max(.5,s.pace)]);
      if(s.chance(.6)) yield* s.act(['scan',s.between(3,6)],['ready',s.between(2,5)]);
      side=-side;
    } while(s.t<until);
  },
  *shade(s,seconds) {
    yield* s.go(s.between(262,292),368,1,.75);
    yield* s.act(['ready',1.5],['crouch',.8],['rest',3],['gaze',2.5,'sigh']);
    yield* passTime(s,seconds*.5);
    if(sleepy(s) && s.chance(.5) && s.rainWithin(seconds*.5)<=wet) {
      yield* s.act(['sleep',1.5,'yawn']);
      yield* asleepFor(s,seconds*.5);
      yield* s.act(['sit',2,'huh']);
    }
    else yield* passTime(s,seconds*.4);
    yield* s.act(['crouch',.8],['ready',1]);
  },
  *visitChest(s,seconds) {
    if(!s.world.chest) {yield* idling.watchTheSea(s,seconds);return;}
    yield* lookInTheChest(s);
    yield* s.act(['crouch',.8],['rest',2,'hum']);
    yield* passTime(s,seconds*.5);
    yield* s.act(['crouch',.8],['ready',1]);
  },
  // He gets something he owns out from behind the palm, sets it up, enjoys it and puts it back.
  *visitThings(s,seconds) {
    const ids=s.world.finds.filter(id=>camp[id] && camp[id].how!=='sky' && !camp[id].heavy &&
      !(id==='lamp' && s.world.nightLight?.own));
    if(!ids.length) {yield* idling.watchTheSea(s,seconds);return;}
    const id=s.world.finds.includes('friend') && s.chance(.35) ? 'friend' : s.choose(ids);
    // A friend wants somewhere to sit, so the stool comes out first.
    const stool=id==='friend' ? yield* setOut(s,'stool') : null;
    const put=yield* setOut(s,id,stool?.x);
    if(id==='friend') {
      yield* s.act(['ready',1.5],['wave',1.4]);
      yield* sitBeside(s,put);
      yield* s.act(['crouch',.8],['sit',4]);
      // It is a good listener.
      for(let i=0;i<2;i++) yield* s.act(['sit',2,'mutter'],['ponder',3],['rest',3.5,'mutter'],[s.choose(['point','sit']),1.8,s.choose(['mutter','laugh','huh'])],['gaze',3],['rest',2.5]);
      yield* s.act(['crouch',.8],['ready',1.4]);
    } else {
      yield* s.act(['ready',2],['crouch',1.6],['crouch',1.4,'shell'],['ready',1.4]);
      yield* sitBeside(s,put);
      yield* s.act(['crouch',.8],['rest',2,'hum']);
      yield* passTime(s,seconds*.5);
      yield* s.act(['crouch',.8],['ready',1]);
    }
    yield* takeIn(s,id,put);
    if(stool) yield* takeIn(s,'stool',stool);
  },
};

// Where a piece stands while it is out: in its usual place, or as near to it as whatever already stands there
// leaves room for. With nothing under it, it stands on the sand.
function outSpot(world,id) {
  const [px,py]=camp[id].at, lamp=world.nightLight;
  const taken=[world.chest?.x,Number.isFinite(world.treasure) ? keepsakes.treasure[0] : undefined].filter(Number.isFinite);
  // To the left of it he sits, and he has to get past between it and his light.
  const light=lamp && !lamp.held && !['moon','plankton','disco'].includes(lamp.kind) ? nightFoot(lamp).x : NaN;
  const free=(at,left,right)=>!(light>at-left && light<at+right);
  const spots=[0,60,-60,120,-120,180,-180].filter(by=>px+by>285 && px+by<720 && taken.every(at=>Math.abs(at-px-by)>52));
  const room=spots.find(by=>free(px+by,120,76)) ?? spots.find(by=>free(px+by,52,52)) ?? 0;
  return [px+room,Math.max(356,py)];
}
const inHand=id=>id==='friend' ? [['coconut',1],['straw-hat',.9,-.06,[0,-5]]] : [camp[id].carry];
const besideIt=put=>[Math.max(120,put.x-34),Math.min(ground,put.y+13)];
// When he sits his feet are further forward.
const sitBeside=(s,{x,y})=>s.go(...besideIt({x:x-24,y}),1,.7);
// The friend sits on the stool. He need not bend down for that.
const handsOn=id=>id==='friend' ? 'reach' : 'crouch';
function* setOut(s,id,onStool) {
  const [px,base]=outSpot(s.world,id==='friend' ? 'stool' : id), sx=onStool ?? px;
  const py=base-(id==='friend' ? campTops.stool : 0), spot={x:sx,y:base};
  yield* s.stash(...inHand(id));
  yield* s.go(...besideIt(spot),1,.85);
  yield* s.act([handsOn(id),1.2,id==='stool' ? 'wood-thump' : 'shell']);
  s.hold();
  const put=camp[id].parts.map(([p,dx,dy,size,a])=>s.add(p,sx+dx,py+dy,{s:size,a,layer:'back',shadow:py===base || base,draw:drawStanding}));
  // The lamp and the star give some light of their own after dark.
  if(['lamp','star'].includes(id) && s.darkness>.35) {
    const tint=id==='lamp' ? '255,196,112' : '255,236,170', size=id==='lamp' ? 62 : 38;
    put.push(s.add('glow',sx,py-9,{layer:'glow',draw(ctx,{x:gx,y:gy},beat) {glow(gx,gy,size+Math.sin(beat*5.3)*2,'rgba('+tint+',.5)');}}));
  }
  return Object.assign(spot,{things:put});
}
function* takeIn(s,id,put) {
  yield* s.go(...besideIt(put),1,.85);
  yield* s.act([handsOn(id),1.2]);
  for(const thing of put.things) s.remove(thing);
  s.hold(...inHand(id));
  // It is in his hand before he straightens up.
  yield* s.act([handsOn(id),.3],['ready',.8,s.chance(.4) ? 'hum' : '']);
  yield* s.stash();
}

pastimes.set('A quiet while',{
  length:{relaxed:13,lively:7,wild:3.5},
  *play(s) {
    yield* tidyUp(s);
    const slow=Math.max(.35,s.pace), until=s.t+(s.rest ?? 1)*s.between(240,420)*s.pace;
    let before=null;
    do {
      if(typeof eveningChore==='function') yield* eveningChore(s,360);
      const ways=['watchTheSea','watchTheSea','studySomething','skipStones','weave','aFewPages','meditate','walkTheBeach','shade','visitThings','visitThings',
        ...(sleepy(s) ? ['lieDown'] : []),
        ...(s.world.chest ? ['visitChest','visitChest'] : []),
        ...(s.world.hut>=6 ? ['atHome','atHome'] : []),
        ...(typeof addedWays==='function' ? addedWays(s) : [])].filter(way=>way!==before && !(s.darkness>.55 && ['aFewPages','weave','shade','atHome'].includes(way)));
      // A storm far out over the sea, once it stands high enough. He seldom lets that go by.
      const storm=s.stormAge?.() ?? null;
      if(storm>95 && storm<285 && !s.sawStorm && s.chance(.85)) {yield* watchTheStorm(s,300-storm);continue;}
      before=s.darkness>.55 && sleepy(s) && s.chance(.4) ? 'lieDown' : s.choose(ways);
      yield* idling[before](s,s.between(70,150)*slow);
      yield s.between(2,5)*slow;
    } while(s.t<until);
    // If a ship is still out there he watches it go.
    while(s.things.some(({p})=>p==='ship')) yield* s.act(['scan',4],['ready',3,s.chance(.3) ? 'sigh' : '']);
  },
});

// Something for the collection ---------------------------------------------------

const arrivals={
  // It takes its time coming in, and he takes his time noticing.
  *tide(s,[p,size,tilt=0]) {
    // A small thing comes to rest within reach of his hand, a big one clear of his feet.
    const px=s.x+((paintingOf(p)?.displayWidth ?? 20)*size<20 ? 46 : 52);
    const thing=s.add(p,1010,462,{s:size,a:tilt+.5,ripple:true,bob:2.2});
    const drift=s.to(thing,{x:px+84,y:431,a:tilt-.3},34*Math.max(.5,s.pace),{smooth:false});
    yield drift*.55;
    yield* s.act(['ready',2.5],['scan',3.2,'huh'],['ready',2],['scan',2.4]);
    yield ()=>thing.x<=px+85;
    yield* s.act(['point',1.6],['ready',.8]);
    yield s.to(thing,{x:px+36,y:416},4.5);
    thing.ripple=false;
    thing.bob=0;
    s.play('splash-big');
    yield s.to(thing,{x:px,y:397,a:tilt},2.2);
    thing.shadow=true;
    yield* s.act(['ready',1.4,'boot-drip'],['crouch',1.6]);
    return thing;
  },
  // He finds it with his toe.
  *dig(s,[p,size,tilt=0]) {
    const px=s.x+44;
    const thing=s.add(p,px,403,{s:size,a:tilt+.6,clip:392});
    s.play('ouch');
    yield* s.act(['offer',.9],['ready',1.4,'grumble'],['crouch',2.2,'huh']);
    for(let i=0;i<6;i++) {
      s.strike(i%2 ? 'strike' : 'crouch');
      s.play('sand-scratch');
      s.run(puff(s,px+s.between(-9,9),391,.7));
      s.to(thing,{y:403-(i+1)*2.4,a:tilt+.6-i*.1},.8);
      yield s.between(1.1,1.9);
      if(i===3) yield* s.act(['sit',3.5,'sigh']);
    }
    thing.clip=undefined;
    thing.shadow=392;
    s.play('coin');
    yield s.to(thing,{y:386,a:tilt},.8);
    yield 1;
    return thing;
  },
};

function ownIt(s,id,put) {
  for(const thing of put) s.remove(thing);
  s.world.finds.push(id);
  s.world.nextFind=s.now()+campGap(s.random);
}

pastimes.set('Something for the collection',{
  length:{relaxed:6,lively:4.5,wild:3.5},
  sand:[470,640],
  when:findIsDue,
  *play(s) {
    const slow=Math.max(.5,s.pace), id=s.choose(stillToFind(s.world).slice(0,3)), piece=camp[id];
    yield* s.go(s.between(380,450),ground,1,.7);
    yield* s.act(['ready',6*slow],['scan',4*slow],['ready',4*slow,'hum']);
    if(id==='kite') {yield* kiteInThePalm(s);return;}
    if(id==='friend') {yield* makeAFriend(s);return;}
    yield* s.go(s.between(500,600),ground,1,.6);
    const thing=yield* arrivals[piece.how](s,piece.carry);
    if(piece.heavy) {
      yield* s.act(['listen',2],['ready',1],[pushPose(thing),1,'wood-thump'],['wide',1.6,'laugh']);
      ownIt(s,id,[]);
      yield* stow(s,thing);
    } else {
      s.remove(thing);
      s.hold(piece.carry);
      yield* s.act(['offer',3,'huh'],['listen',2.4],['offer',2.6],['high',1.8,'laugh'],['ready',1]);
      // A boot full of water.
      if(id==='boot') yield* s.act(['wave',1.4,'boot-water'],['offer',2,'huh'],['scan',2]);
      yield* s.act(['crouch',.8],['sit',4*slow,'hum']);
      yield* turnOverInHand(s,s.between(14,26)*slow);
      yield* s.act(['crouch',.8],['ready',1]);
      // Then it goes where everything goes.
      ownIt(s,id,[]);
      yield* s.stash();
    }
    yield* s.go(s.between(380,460),384,1,.8);
    yield* s.act(['ready',1],['wide',1.6,'sigh'],['crouch',.8],['rest',3,'hum']);
    yield* passTime(s,s.between(14,26)*slow);
    yield* s.act(['crouch',.8],['ready',1.5]);
  },
});

// He looks at a new thing from every side.
function* turnOverInHand(s,seconds) {
  const until=s.t+seconds;
  while(s.t<until) yield* s.act(['sit',s.between(2.5,4)],['cupped',s.between(1.5,3),s.choose(['huh','hum','mutter','shell'])]);
}

function* kiteInThePalm(s) {
  const [px,py]=camp.kite.at, slow=Math.max(.5,s.pace);
  s.play('wind-gust');
  const kite=s.add('kite',1010,96,{s:.95,a:-.3,layer:'back',inPalm:true});
  s.run(function*() {yield 2;s.play('kite');}());
  yield* s.act(['ready',1]);
  s.to(kite,{x:px+150,y:104,a:.2},13*slow+3);
  yield 5*slow;
  yield* s.act(['scan',2.6,'huh'],['point',1.8]);
  yield ()=>kite.x<=px+151;
  yield s.to(kite,{x:px,y:py,a:.5},4);
  s.play('palm-rustle');
  yield* s.act(['wide',1.2,'gasp'],['ready',1]);
  yield* s.go(px-14,374,1);
  for(let i=0;i<3;i++) {
    yield* s.act(['crouch',.5]);
    s.strike('high');
    if(i===1) s.play('strain');
    for(let k=0;k<=10;k++) {s.dy=-Math.sin(k/10*Math.PI)*17;yield .05;}
    yield* s.act(['ready',s.between(1.2,2.4),i===2 ? 'sigh' : '']);
  }
  // Well. It does look nice up there.
  yield* s.go(px+64,382,-1,.7);
  yield* s.act(['ready',4*slow],['scan',3.5],['ready',1.4,'huh'],['wide',1.8,'laugh'],['ready',1.5]);
  ownIt(s,'kite',[kite]);
  yield* s.act(['crouch',.8],['gaze',4,'hum']);
  yield* passTime(s,s.between(30,50)*slow);
  yield* s.act(['crouch',.8],['ready',1.4]);
}

// He has had enough of talking to himself.
function* makeAFriend(s) {
  const slow=Math.max(.5,s.pace), [[,,,size,a],[,hx,hy,hatSize,hatTilt]]=camp.friend.parts;
  yield* s.stash(['coconut',1]);
  yield* s.go(470,382,1,.8);
  yield* s.act(['offer',3],['listen',3.4],['offer',2.4,'huh'],['scan',1.4],['offer',2.6,'mutter']);
  // It wants somewhere to sit, so the stool comes out first.
  yield* s.stash();
  const stool=yield* setOut(s,'stool'), px=stool.x, py=stool.y-campTops.stool;
  yield* s.stash(['coconut',1]);
  yield* s.go(px-34,372,1,.8);
  yield* s.act(['reach',1.2]);
  s.hold();
  const head=s.add('coconut',px,py,{s:size,a:a+.5,layer:'back',rest:a,shadow:stool.y,draw:drawStanding});
  s.play('coconut');
  yield s.to(head,{a},1);
  yield* s.act(['ready',2.4],['crouch',2],['ready',1.5,'huh'],['scan',2]);
  yield* s.stash(['straw-hat',.9]);
  yield* s.go(px-34,372,1,.8);
  yield* s.act(['offer',1.4],['reach',1.2]);
  s.hold();
  const hat=s.add('straw-hat',px+hx,py+hy,{s:hatSize,a:hatTilt,layer:'back',rest:hatTilt,shadow:stool.y,draw:drawStanding});
  s.play('cloth');
  yield* s.act(['ready',3],['wave',2,'hey'],['ready',3*slow]);
  ownIt(s,'friend',[]);
  yield* s.act(['offer',2,'mutter'],['ready',2],['listen',3],['ready',.8,'laugh']);
  yield* sitBeside(s,stool);
  yield* s.act(['crouch',.8],['sit',5*slow]);
  for(let i=0;i<4;i++) yield* s.act(['sit',2,'mutter'],['sit',s.between(5,9)*slow],['sit',1.4,s.choose(['laugh','huh','sigh'])],['sit',s.between(3,6)*slow]);
  yield* passTime(s,20*slow,[siftSand,sing]);
  yield* s.act(['crouch',.8],['ready',1],['wave',1.6],['ready',1]);
  yield* takeIn(s,'friend',{x:px,y:stool.y,things:[head,hat]});
  yield* takeIn(s,'stool',stool);
}

// Housewarming ---------------------------------------------------------------------

function* perch(s,gull,px,py,seconds=5) {
  gull.p='bird';gull.flap=9;gull.shadow=false;gull.rests=0;
  gull.flip=px>gull.x ? 1 : -1;
  yield s.to(gull,{x:px,y:py},seconds);
  gull.p='gull-rest';gull.flap=0;gull.shadow=true;
  s.play('gull-land');
}
function* flyOff(s,gull,px=1040,seconds=4) {
  gull.p='bird';gull.flap=9;gull.shadow=false;gull.rests=0;
  gull.flip=px>gull.x ? 1 : -1;
  yield s.to(gull,{x:px,y:80},seconds);
  s.remove(gull);
}

// Once, when he has found the last piece. Everybody comes, and nothing goes wrong.
pastimes.set('Housewarming',{
  // The guests sit to the right of the fire, so it has to stand on the left half of the beach.
  sand:[540,790],
  length:{relaxed:8,lively:6,wild:4.5},
  when:partyIsDue,
  *play(s) {
    // If his evening fire is already going, the party gathers round that one (nightfall.js).
    const evening=s.world.nightLight, burning=typeof fireKinds!=='undefined' && fireKinds.includes(evening?.kind) && evening.lit;
    const slow=Math.max(.5,s.pace), fx=burning ? nightFoot(evening).x : 470;
    s.world.party=true;
    yield* s.go(430,384,1,.7);
    yield* s.act(['ready',3*slow],['scan',5*slow],['wide',2.4,'sigh'],['ready',2*slow]);
    let flames=null, light=null;
    // With his legs stretched out his toes stay clear of the logs.
    const seat=fx-60;
    if(burning) {
      yield* s.go(seat);
      yield* s.act(['crouch',1.2],['offer',2.4,'hum']);
    } else {
      yield* s.stash(['plank',.9]);
      yield* s.go(seat);
      yield* s.act(['crouch',1.4,'wood-thump']);
      s.hold();
      // The plank goes on the pile, and the pile is there by the time he lets go of it.
      const last=s.add('plank',s.x+23,382,{s:.9});
      flames=s.add('fire',fx,391,{s:.95,eaten:1,o:0});
      s.to(flames,{o:1},.45);
      yield s.to(last,{x:fx,y:386},.45);
      s.remove(last);
      light=s.add('glow',fx,378,{layer:'glow',o:0,draw(ctx,{x:px,y:py},beat) {glow(px,py,64+Math.sin(beat*8)*5,'rgba(255,176,92,.4)');}});
      yield* s.act(['raise',.7],['strike',.5,'hammer'],['crouch',2,'blow']);
      s.play('fire');
      s.to(light,{o:1},2);
      s.standing=[{x:fx,foot:391,half:33,front:7,back:22}];
      yield s.to(flames,{eaten:0},1.6);
    }
    yield* s.act(['ready',1.5],['crouch',.8],['sit',8*slow,'hum']);
    // The first guest has brought a shell.
    const crab=addCrab(s,990,434,.95), shell=s.add('shell',990,420,{s:.6});
    const ride=s.run(function*() {while(true) {shell.x=crab.x;shell.y=crab.y-15;yield;}}());
    yield* crabWalk(s,crab,fx+92,17*slow,392);
    yield* s.act(['ready',1],['wave',1.8,'hey'],['offer',1.4]);
    s.stop(ride);
    yield s.to(shell,{x:fx+64,y:389},.8,{arc:12});
    shell.shadow=true;
    s.play('shell');
    yield* s.act(['offer',1.5,'laugh'],['ready',.8],['crouch',.6],['sit',6*slow]);
    const gulls=[s.add('bird',-40,110,{s:.85,flap:9}),s.add('bird',1010,90,{s:.8,flap:8})];
    yield* perch(s,gulls[0],fx-110,392);
    yield 3*slow;
    yield* perch(s,gulls[1],fx+126,394);
    yield* s.act(['sit',4*slow],['sit',1.6,'laugh'],['sit',4*slow]);
    // And the last one, who set out early and is still late.
    const turtle=s.add('turtle',1000,440,{s:1,ripple:true,flip:-1}), cake=s.add('cake',1000,424,{s:propSize.cake});
    const carry=s.run(function*() {while(true) {cake.x=turtle.x;cake.y=turtle.y-17;yield;}}());
    yield s.to(turtle,{x:fx+214,y:404},24*slow,{smooth:false});
    turtle.ripple=false;turtle.shadow=true;
    s.play('turtle');
    yield* s.act(['ready',1.2,'gasp'],['wide',1.6,'laugh']);
    yield* s.go(fx+176,ground,1);
    yield* s.act(['crouch',1.2]);
    s.stop(carry);
    s.remove(cake);
    s.hold(['cake',propSize.cake]);
    yield* s.act(['offer',2.2,'applause'],['high',1.8,'laugh']);
    yield* s.go(seat,ground,1);
    yield* s.act(['crouch',.8],['sit',1.5]);
    for(let i=0;i<5;i++) {s.play(i%2 ? 'slurp' : 'cake-sand');s.hold(['cake',propSize.cake]);s.held[0].eaten=i/5;yield 2.4*slow;}
    s.hold();
    // Then there is music.
    s.play('radio-melody');
    const hop=s.run(function*() {while(true) {yield s.to(crab,{y:380},.22);yield s.to(crab,{y:392},.22);s.play('crab-castanet');yield .5;}}());
    yield* s.act(['ready',.8]);
    for(let i=0;i<6;i++) {
      s.face=i%2 ? -1 : 1;
      yield* s.act(['high',.7,i%2 ? '' : 'notes'],['wide',.7],['wave',.7],['wide',.6]);
    }
    s.stop(hop);
    s.to(crab,{y:392},.2);
    s.face=1;
    yield* s.act(['wide',1.5,'laugh'],['ready',1.2],['crouch',.8],['sit',4]);
    // The best part of any party.
    yield* passTime(s,75*slow,[siftSand,sing]);
    s.play('yawn');
    s.run(flyOff(s,gulls[0],-60,5));
    yield* s.act(['sit',2]);
    yield* s.act(['ready',1],['wave',2],['ready',1.5]);
    s.run(flyOff(s,gulls[1],1040,5));
    turtle.flip=1;
    s.run(function*() {yield s.to(turtle,{x:1010,y:444},20*slow,{smooth:false});s.remove(turtle);}());
    yield* s.act(['wave',2.2],['ready',3*slow]);
    yield* crabWalk(s,crab,1010,12*slow,438);
    s.remove(crab);
    yield* s.act(['ready',2*slow],['scan',4],['crouch',1]);
    yield* s.go(fx+104,ground,-1);
    yield* s.act(['crouch',1]);
    s.remove(shell);
    s.hold(['shell',.6]);
    yield* s.act(['offer',2.4,'sigh'],['ready',1]);
    yield* s.go(seat,ground,1);
    yield* s.act(['crouch',.8]);
    yield* passTime(s,20*slow,[siftSand,sing]);
    yield* s.act(['sit',1.5,'yawn'],['ready',.8]);
    // His own fire stays in for the night. The party one goes out.
    if(!burning) {
      s.play('fizz');
      s.to(light,{o:0},2);
      yield s.to(flames,{eaten:1},2);
      s.remove(light);
      // He takes the logs along again.
      yield* s.act(['ready',.8],['reach',.7],['crouch',.8]);
      s.remove(flames);
      s.standing=[];
      s.hold(['plank',.9]);
    }
    yield* s.act(['ready',1.5]);
    yield* s.stash();
  },
});
