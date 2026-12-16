'use strict';

// What he gathers, where he keeps it, and the quiet time between one story and the next.
// This is meant to be very slow. A new piece turns up about once a week, counted on the real clock,
// so the beach fills up over a couple of months. Whole numbers, because only those are kept.

const hours=count=>Math.round(count*36e5);
const laterBy=count=>Date.now()+hours(count);
const campGap=random=>hours(100+random()*120);
const costumeGap=random=>hours(150+random()*140);
const hutGap=random=>hours(50+random()*46);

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
  lamp:     {at:[513,342],on:'crate',carry:['lamp',.9],how:'dig',parts:[['lamp',0,0,.85,0]]},
  friend:   {at:[494,370],on:'stool',carry:['coconut',1.2],how:'make',parts:[['coconut',0,0,1.35,.1],['straw-hat',0,-13,.72,-.06]]},
  flag:     {at:[684,341],carry:['flag',1.1],how:'tide',parts:[['flag',0,3,1.35,.04]]},
  kite:     {at:[352,150],how:'sky',parts:[['kite',0,0,.95,.5]]},
  star:     {at:[346,338],on:'stones',carry:['star',.9],how:'dig',parts:[['star',0,0,.72,.05]]},
};
// How far above the sand the top of a piece is, for whatever stands on it.
const campTops={crate:28,stool:22,stones:27};

function campSpot(id) {
  const {at:[px,py],on}=camp[id];
  return [px,py-(on ? campTops[on] : 0)];
}

function drawStanding(ctx,{p,x:px,y:py,s=1,a=0}) {
  const art=paintedObjects.get(p);
  drawProp(ctx,p,px,py-(art ? art.displayHeight*(1-art.anchorY)*Math.abs(s) : 0),s,a,1,0);
}

// Standing things go in from the back of the beach to the front.
function drawCamp(ctx,world,visible=()=>true) {
  // On a lantern night his own lamp is off the crate and over by the light (nightfall.js).
  const ids=(world.finds ?? []).filter(id=>camp[id] && !(id==='lamp' && world.nightLight?.own)).sort((a,b)=>camp[a].at[1]-camp[b].at[1] || (camp[a].on ? 1 : -1));
  for(const id of ids) {
    const {at:[,base],on,how,parts}=camp[id], [px,py]=campSpot(id);
    if(!visible(how==='sky' ? 0 : base)) continue;
    // One shadow for the whole group, and for whatever stands on it.
    if(how!=='sky') castShadow(ctx,'camp '+id,pen=>{
      for(const [p,dx,dy,s,a] of parts) drawStanding(pen,{p,x:dx,y:dy,s,a});
    },px,py,{level:base});
    // Painted once and copied, since none of it moves.
    drawStill(ctx,'camp '+id,pen=>{
      for(const [p,dx,dy,s,a] of parts) drawStanding(pen,{p,x:px+dx,y:py+dy,s,a});
    },[px-80,py-130,160,160]);
  }
}

// The lamp and the star he found give the camp some light after dark.
function drawCampGlow(world,darkness,time) {
  const night=ease((darkness-.35)/.4);
  if(night<.02) return;
  const flicker=.9+.1*Math.sin(time*5.3)*Math.sin(time*1.9);
  for(const [id,radius,color] of [['lamp',58,[255,196,112]],['star',30,[255,236,170]]]) if(world.finds?.includes(id) && !(id==='lamp' && world.nightLight?.own)) {
    const [px,py]=campSpot(id);
    glow(px,py-9,radius,'rgba('+color+','+.5*night*flicker+')');
    glow(px,py-9,radius*.3,'rgba(255,244,214,'+.55*night*flicker+')');
  }
}

const stillToFind=world=>Object.keys(camp).filter(id=>!world.finds.includes(id) && (!camp[id].on || world.finds.includes(camp[id].on)));
const findIsDue=world=>stillToFind(world).length>0 && Date.now()>=world.nextFind;
const partyIsDue=world=>!world.party && stillToFind(world).length===0 && Date.now()>=world.nextFind;

// Behind the palm and back ------------------------------------------------------

// Where the bushes really do cover each big thing, measured against the painting: [x, lowest edge,
// how far that edge is below the middle of the object, tilt]. Nothing is ever lowered into the ground.
const behindBushes={'jet-engine':[182,348,10.7,.1],satellite:[148,348,12,-.05],crate:[158,349,.7,0],
  'crate-open':[158,347,.7,0],vanity:[198,351,.7,0]};

// Pushed along the sand and in behind the leaves.
function* stow(s,thing,speed=.6) {
  const [px,base,foot,tilt]=behindBushes[thing.p], level=thing.y, lean=thing.a;
  thing.layer='back';
  yield* s.go(Math.min(780,thing.x+36),Math.min(ground,Math.max(350,thing.y)),-1);
  yield* s.act(['reach',.8,'strain']);
  const from=thing.x, push=s.run(function*() {
    while(true) {
      thing.x=Math.max(px,Math.min(thing.x,s.x-34));
      const p=ease(Math.min(1,(from-thing.x)/Math.max(1,from-272)));
      thing.y=mix(level,base-foot,p);
      thing.a=mix(lean,tilt,p);
      thing.behind=thing.x<290;
      thing.shadow=thing.x>268;
      yield;
    }
  }());
  s.play('wood-drag');
  yield* s.go(px+34,340,-1,speed);
  s.stop(push);
  s.play('palm-rustle');
  yield s.to(thing,{x:px,o:0},1.4);
  s.remove(thing);
}

// He comes out backwards, pulling it after him.
function* bringOut(s,p,px,py,size) {
  const [from,base,foot,tilt]=behindBushes[p];
  yield* s.go(palmStash.x,palmStash.y);
  s.hidden=true;
  s.play('palm-rustle');
  const thing=s.add(p,from,base-foot,{s:size,a:tilt,o:0,layer:'back',behind:true});
  yield s.to(thing,{o:1},1.4);
  s.hidden=false;
  yield* s.go(from+36,340,-1);
  yield* s.act(['reach',.8,'strain']);
  const pull=s.run(function*() {
    while(true) {
      thing.x=Math.min(px,Math.max(thing.x,s.x-36));
      const p=ease(Math.max(0,(thing.x-272)/Math.max(1,px-272)));
      thing.y=mix(base-foot,py,p);
      thing.a=tilt*(1-p);
      thing.behind=thing.x<290;
      thing.shadow=thing.x>268;
      yield;
    }
  }());
  s.play('wood-drag');
  yield* s.go(px+36,Math.min(ground,py+6),-1,.6);
  s.stop(pull);
  Object.assign(thing,{x:px,y:py,a:0,behind:false,shadow:true});
  yield* s.act(['ready',1,'sigh']);
  return thing;
}

// No bush hides a piano. It comes apart from the lid down, and he carries the boards away.
const pianoParts=[.76,.5,.26,0];
const boardsInHand=[['board',.95,-.1],['board',.9,.05,[-2,-4]]];
function* hammering(s,blows) {
  for(let i=0;i<blows;i++) yield* s.act(['raise',.7],['strike',.5,'hammer'],['ready',s.between(.3,1)]);
}
function* takeApart(s,piano) {
  const side=Math.max(130,piano.x-56);
  yield* s.stash(['hammer',1]);
  for(const [i,left] of pianoParts.entries()) {
    yield* s.go(side,ground,1,.7);
    if(i) {
      yield* s.act(['crouch',1]);
      s.remove(s.tool);
      s.hold(['hammer',1]);
      yield* s.act(['ready',.8]);
    }
    yield* hammering(s,3);
    const last=!left;
    s.hold();
    if(!last) s.tool=s.add('hammer',side+14,389,{s:1,a:1.5,shadow:true});
    yield* s.act(['reach',1.2,'strain']);
    if(last) s.remove(piano);
    else piano.keep=left;
    s.play('wood-drag');
    s.hold(...boardsInHand,...(last ? [['hammer',.9,.3,[4,-10]]] : []));
    yield* s.act(['offer',1.2],['ready',1]);
    yield* s.stash();
    yield .8;
  }
}
// And back together again, for the one night he needs it.
function* putTogether(s,px,py,size) {
  const side=px-56, piano=s.add('piano',px,py,{s:size,layer:'back',o:0,keep:0});
  for(const [i,left] of [...pianoParts.slice(0,3).reverse(),undefined].entries()) {
    yield* s.stash(...boardsInHand,...(i ? [] : [['hammer',.9,.3,[4,-10]]]));
    yield* s.go(side,ground,1,.7);
    yield* s.act(['crouch',1.2,'wood-thump']);
    if(s.tool) s.remove(s.tool);
    s.hold(['hammer',1]);
    Object.assign(piano,{keep:left,o:1,shadow:true});
    yield* s.act(['ready',.8]);
    yield* hammering(s,3);
    if(left) {
      yield* s.act(['crouch',.9]);
      s.hold();
      s.tool=s.add('hammer',side+14,389,{s:1,a:1.5,shadow:true});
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
    yield* s.act(['ready',.7],['scan',2.4],['ready',1]);
  }
  for(const big of things.filter(({p})=>heavyThings.has(p))) {
    if(big.p==='piano') {
      yield* lastSong(s,big);
      yield* takeApart(s,big);
    } else yield* stow(s,big);
    putAway(big);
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
  // A nap, with his hat, a book or a cloth over his eyes. He never lies there bareheaded and staring
  // at the sky, because from across the room that looks like something worse.
  *lieDown(s,seconds) {
    const cover=sleepCover(s), size=cover==='straw-hat' ? 1 : sleepCovers[cover];
    yield* s.stash([cover,size]);
    yield* s.go(s.between(430,640),s.between(376,388),1,.75);
    yield* s.act(['ready',1.5],['high',1.6,'yawn'],['crouch',.8],['sit',3]);
    s.hold();
    s.lying={pose:s.choose(['belly','pillow']),cover};
    s.play('cloth');
    yield 1.5;
    yield* asleepFor(s,seconds);
    s.lying=null;
    s.hold([cover,size]);
    yield* s.act(['sit',3,'yawn'],['crouch',.8],['ready',1.2]);
    yield* s.stash();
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
    if(s.chance(.5)) {
      yield* s.act(['sleep',1.5,'yawn']);
      yield* asleepFor(s,seconds*.5);
      yield* s.act(['sit',2,'huh']);
    }
    else yield* passTime(s,seconds*.4);
    yield* s.act(['crouch',.8],['ready',1]);
  },
  // He goes and looks at something he owns. Sometimes it needs turning a little.
  *visitThings(s,seconds) {
    const ids=s.world.finds.filter(id=>camp[id] && camp[id].how!=='sky');
    if(!ids.length) {yield* idling.watchTheSea(s,seconds);return;}
    const id=s.world.finds.includes('friend') && s.chance(.45) ? 'friend' : s.choose(ids);
    const [px]=camp[id].at, side=px>560 ? -1 : 1;
    yield* s.go(px-side*36,372,side,.75);
    if(id==='friend') {
      yield* s.act(['ready',1.5],['wave',1.4],['crouch',.8],['sit',4]);
      // It is a good listener.
      for(let i=0;i<3;i++) yield* s.act(['sit',2,'mutter'],['ponder',3],['rest',3.5,'mutter'],[s.choose(['point','sit']),1.8,s.choose(['mutter','laugh','huh'])],['gaze',3],['rest',2.5]);
      yield* passTime(s,seconds*.4);
    } else yield* s.act(['ready',2.5],['crouch',2.4],['crouch',1.6,'shell'],['ready',2]);
    if(id!=='friend') {
      yield* s.act(['crouch',.8],['rest',2,'hum']);
      yield* passTime(s,seconds*.7);
    }
    yield* s.act(['crouch',.8],['ready',1.4]);
  },
};

pastimes.set('A quiet while',{
  length:{relaxed:13,lively:7,wild:3.5},
  *play(s) {
    yield* tidyUp(s);
    const slow=Math.max(.35,s.pace), until=s.t+(s.rest ?? 1)*s.between(600,960)*s.pace;
    let before=null;
    do {
      if(typeof eveningChore==='function') yield* eveningChore(s,360);
      const ways=['watchTheSea','watchTheSea','studySomething','skipStones','weave','aFewPages','meditate','lieDown','walkTheBeach','shade','visitThings',
        ...(s.world.hut>=6 ? ['atHome','atHome'] : [])].filter(way=>way!==before && !(s.darkness>.55 && ['aFewPages','weave'].includes(way)));
      before=s.darkness>.55 && before!=='lieDown' && s.chance(.65) ? 'lieDown' : s.choose(ways);
      yield* idling[before](s,s.between(150,320)*slow);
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
    const px=s.x+52;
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
    const px=s.x+30;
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
    s.play('coin');
    yield s.to(thing,{y:386,a:tilt},.8);
    thing.shadow=392;
    yield 1;
    return thing;
  },
};

// The thing he is carrying becomes the things he arranges.
function* arrange(s,id) {
  const piece=camp[id], [px,py]=campSpot(id), base=piece.at[1], put=[];
  for(const [p,dx,dy,size,a] of piece.parts) {
    yield* s.act(['crouch',1.3]);
    put.push(s.add(p,px+dx,py+dy,{s:size,a:a+.22,layer:'back',rest:a,draw:drawStanding}));
    s.play(piece.heavy ? 'wood-thump' : 'shell');
    yield 1.1;
  }
  s.hold();
  // Crooked. He has standards.
  yield* s.act(['ready',1.6]);
  yield* s.go(Math.min(780,px-74),Math.min(ground,base+34),1,.7);
  yield* s.act(['ready',2.6],['scan',2.8],['ready',1.2,'huh']);
  yield* s.go(px-34,Math.min(ground,base+25),1,.8);
  yield* s.act(['crouch',1]);
  for(const thing of put) s.to(thing,{a:thing.rest-.07},.9);
  s.play('sand-scratch');
  yield* s.act(['crouch',1.6],['ready',2.4],['crouch',.9]);
  for(const thing of put) s.to(thing,{a:thing.rest},.6);
  yield 1.2;
  return put;
}

function ownIt(s,id,put) {
  for(const thing of put) s.remove(thing);
  s.world.finds.push(id);
  s.world.nextFind=s.now()+campGap(s.random);
}

pastimes.set('Something for the collection',{
  length:{relaxed:6,lively:4.5,wild:3.5},
  when:findIsDue,
  *play(s) {
    const slow=Math.max(.5,s.pace), id=s.choose(stillToFind(s.world).slice(0,3)), piece=camp[id];
    yield* s.go(s.between(380,450),ground,1,.7);
    yield* s.act(['ready',6*slow],['scan',4*slow],['ready',4*slow,'hum']);
    if(id==='kite') {yield* kiteInThePalm(s);return;}
    if(id==='friend') {yield* makeAFriend(s);return;}
    yield* s.go(s.between(500,600),ground,1,.6);
    const thing=yield* arrivals[piece.how](s,piece.carry);
    const [px]=campSpot(id), base=piece.at[1];
    if(piece.heavy) {
      yield* s.act(['listen',2],['ready',1],['reach',1,'wood-thump'],['wide',1.6,'laugh']);
      // All the way up the beach, with a rest halfway.
      thing.layer='back';
      for(const [x2,y2] of [[(thing.x+px)/2+30,(390+base)/2+14],[px+38,base+14]]) {
        yield* s.go(Math.min(780,thing.x+38),Math.min(ground,thing.y),-1);
        yield* s.act(['reach',1,'strain']);
        const from=[thing.x,thing.y], span=Math.max(1,thing.x-(x2-36));
        const push=s.run(function*() {
          while(true) {thing.x=Math.min(thing.x,s.x-36);thing.y=mix(from[1],y2-12,ease((from[0]-thing.x)/span));yield;}
        }());
        s.play('wood-drag');
        yield* s.go(x2,Math.min(ground,y2),-1,.5);
        s.stop(push);
        yield* s.act(['ready',4*slow,'sigh']);
      }
      s.remove(thing);
      const put=[s.add('crate',thing.x,base,{s:piece.parts[0][3],a:0,layer:'back',draw:drawStanding})];
      yield s.to(put[0],{x:px},1.4);
      yield* s.act(['ready',2],['strike',.8,'wood-thump'],['ready',2,'hum'],['wide',1.6,'laugh']);
      ownIt(s,id,put);
    } else {
      s.remove(thing);
      s.hold(piece.carry);
      yield* s.act(['offer',3,'huh'],['listen',2.4],['offer',2.6],['high',1.8,'laugh'],['ready',1]);
      if(id==='boot') {
        // A boot full of water, and then a better idea.
        yield* s.act(['wave',1.4,'boot-water'],['offer',2,'huh'],['scan',2]);
        yield* s.stash(['boot',1],['shamrock',1,0,[-2,-12]]);
      }
      yield* s.go(px-34,Math.min(ground,base+25),1,.8);
      ownIt(s,id,yield* arrange(s,id));
    }
    // Then he just looks at it. He earned that.
    yield* s.go(Math.max(120,px-84),Math.min(ground,base+32),1,.7);
    yield* s.act(['ready',3*slow],['wide',1.6,'sigh'],['ready',1.5],['crouch',.8],['rest',3,'hum']);
    yield* passTime(s,s.between(30,55)*slow);
    yield* s.act(['crouch',.8],['ready',1.5]);
  },
});

function* kiteInThePalm(s) {
  const [px,py]=camp.kite.at, slow=Math.max(.5,s.pace);
  s.play('wind-gust');
  const kite=s.add('kite',1010,96,{s:.95,a:-.3,layer:'back'});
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
  const slow=Math.max(.5,s.pace), [px,py]=campSpot('friend'), [[,,,size,a],[,hx,hy,hatSize,hatTilt]]=camp.friend.parts;
  yield* s.stash(['coconut',1.2]);
  yield* s.go(470,382,1,.8);
  yield* s.act(['offer',3],['listen',3.4],['offer',2.4,'huh'],['scan',1.4],['offer',2.6,'mutter']);
  yield* s.go(px-34,372,1,.8);
  yield* s.act(['reach',1.2]);
  s.hold();
  const head=s.add('coconut',px,py,{s:size,a:a+.5,layer:'back',rest:a,draw:drawStanding});
  s.play('coconut');
  yield s.to(head,{a},1);
  yield* s.act(['ready',2.4],['crouch',2],['ready',1.5,'huh'],['scan',2]);
  yield* s.stash(['straw-hat',.8]);
  yield* s.go(px-34,372,1,.8);
  yield* s.act(['offer',1.4],['reach',1.2]);
  s.hold();
  const hat=s.add('straw-hat',px+hx,py+hy,{s:hatSize,a:hatTilt,layer:'back',rest:hatTilt,draw:drawStanding});
  s.play('cloth');
  yield* s.act(['ready',3],['wave',2,'hey'],['ready',3*slow]);
  ownIt(s,'friend',[head,hat]);
  yield* s.act(['offer',2,'mutter'],['ready',2],['listen',3],['ready',.8,'laugh'],['crouch',.8],['sit',5*slow]);
  for(let i=0;i<4;i++) yield* s.act(['sit',2,'mutter'],['sit',s.between(5,9)*slow],['sit',1.4,s.choose(['laugh','huh','sigh'])],['sit',s.between(3,6)*slow]);
  yield* passTime(s,20*slow,[siftSand,sing]);
  yield* s.act(['crouch',.8],['ready',1],['wave',1.6],['ready',1]);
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

// Once, when the last piece is in its place. Everybody comes, and nothing goes wrong.
pastimes.set('Housewarming',{
  length:{relaxed:8,lively:6,wild:4.5},
  when:partyIsDue,
  *play(s) {
    // If his evening fire is already going, the party gathers round that one (nightfall.js).
    const evening=s.world.nightLight, burning=typeof fireKinds!=='undefined' && fireKinds.includes(evening?.kind) && evening.lit;
    const slow=Math.max(.5,s.pace), fx=burning ? nightSpot.x : 470;
    s.world.party=true;
    yield* s.go(430,384,1,.7);
    yield* s.act(['ready',3*slow],['scan',5*slow],['wide',2.4,'sigh'],['ready',2*slow]);
    let flames=null, light=null;
    if(burning) {
      yield* s.go(fx-34);
      yield* s.act(['crouch',1.2],['offer',2.4,'hum']);
    } else {
      yield* s.stash(['plank',.9]);
      yield* s.go(fx-34);
      yield* s.act(['crouch',1.4,'wood-thump']);
      s.hold();
      flames=s.add('fire',fx,391,{s:.95,o:0,layer:'back'});
      light=s.add('glow',fx,378,{layer:'glow',o:0,draw(ctx,{x:px,y:py},beat) {glow(px,py,64+Math.sin(beat*8)*5,'rgba(255,176,92,.4)');}});
      yield* s.act(['raise',.7],['strike',.5,'hammer'],['crouch',2,'blow']);
      s.play('fire');
      s.to(light,{o:1},2);
      yield s.to(flames,{o:1},1.6);
    }
    yield* s.act(['ready',1.5],['crouch',.8],['sit',8*slow,'hum']);
    // The first guest has brought a shell.
    const crab=addCrab(s,990,434,.95), shell=s.add('shell',990,420,{s:.6});
    const ride=s.run(function*() {while(true) {shell.x=crab.x;shell.y=crab.y-15;yield;}}());
    yield* crabWalk(s,crab,fx+92,17*slow,392);
    yield* s.act(['ready',1],['wave',1.8,'hey'],['offer',1.4]);
    s.stop(ride);
    yield s.to(shell,{x:fx+64,y:389},.8,{arc:12});
    s.play('shell');
    yield* s.act(['offer',1.5,'laugh'],['ready',.8],['crouch',.6],['sit',6*slow]);
    const gulls=[s.add('bird',-40,110,{s:.85,flap:9}),s.add('bird',1010,90,{s:.8,flap:8})];
    yield* perch(s,gulls[0],fx-96,392);
    yield 3*slow;
    yield* perch(s,gulls[1],fx+140,394);
    yield* s.act(['sit',4*slow],['sit',1.6,'laugh'],['sit',4*slow]);
    // And the last one, who set out early and is still late.
    const turtle=s.add('turtle',1000,440,{s:1,ripple:true,flip:-1}), cake=s.add('cake',1000,424,{s:.95});
    const carry=s.run(function*() {while(true) {cake.x=turtle.x;cake.y=turtle.y-17;yield;}}());
    yield s.to(turtle,{x:fx+214,y:404},24*slow,{smooth:false});
    turtle.ripple=false;turtle.shadow=true;
    s.play('turtle');
    yield* s.act(['ready',1.2,'gasp'],['wide',1.6,'laugh']);
    yield* s.go(fx+176,ground,1);
    yield* s.act(['crouch',1.2]);
    s.stop(carry);
    s.remove(cake);
    s.hold(['cake',1]);
    yield* s.act(['offer',2.2,'applause'],['high',1.8,'laugh']);
    yield* s.go(fx-34);
    yield* s.act(['crouch',.8],['sit',1.5]);
    for(let i=0;i<5;i++) {s.play(i%2 ? 'slurp' : 'cake-sand');s.hold(['cake',1-i*.14]);yield 2.4*slow;}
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
    yield* s.go(fx+42,ground,1);
    yield* s.act(['crouch',1]);
    s.remove(shell);
    s.hold(['shell',.6]);
    yield* s.act(['offer',2.4,'sigh'],['ready',1]);
    yield* s.go(fx-34);
    yield* s.act(['crouch',.8]);
    yield* passTime(s,20*slow,[siftSand,sing]);
    yield* s.act(['sit',1.5,'yawn'],['ready',.8]);
    // His own fire stays in for the night. The party one goes out.
    if(!burning) {
      s.play('fizz');
      s.to(light,{o:0},2);
      yield s.to(flames,{o:0},2);
      s.remove(flames);
      s.remove(light);
    }
    yield* s.act(['ready',1.5]);
    yield* s.stash();
  },
});
