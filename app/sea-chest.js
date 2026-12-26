'use strict';

// Now and then the sea brings him a chest. Unlike everything else he finds, it is too big and too good to
// go behind the palm, so it stands out on the sand, in a different place each time. It is never his for
// long: after a day or three it falls to pieces, or somebody comes for it. Sometimes he sees it happen.
// Sometimes he sleeps through the whole thing.

// Up the beach like the treasure, and never on the way to the palm.
const chestSpots=[[690,360],[516,346],[470,348]];
const chestEnds=['breaks','saucer','gulls','tentacles'];
const chestSize=.95;
// From the sand to the top of its lid, where the gulls take hold.
const chestTop=31;
const chestIsDue=world=>!world.chest && (world.round ?? 0)>=12 && Date.now()>=(world.nextChest ?? 0);
const chestIsGoing=world=>Boolean(world.chest) && Date.now()>=world.chest.until;

// Walks it along the sand in front of him, whichever way it has to go.
function* shoveChest(s,chest,toX,toY) {
  const side=toX>chest.x ? 1 : -1, low=pushPose(chest)!=='reach', edge=roomBeside(chest,-side,0), gap=edge+haulReach(low);
  yield* goRound(s,chest,chest.x-side*gap,Math.min(ground,chest.y+4),side,.8);
  yield* s.act([haulPoses[low ? 'low' : 'tall'][0],1,'strain']);
  const from=[chest.x,chest.y], span=Math.max(1,Math.abs(toX-chest.x));
  s.play('wood-drag');
  yield* s.haul(chest,toX-side*gap,Math.min(ground,toY+8),edge,low,()=>{chest.y=mix(from[1],toY,ease(Math.abs(chest.x-from[0])/span));});
  chest.x=toX;chest.y=toY;
}

// What is inside, the first time he opens it.
const chestInside={
  *crown(s) {
    s.hold(['crown',.9]);
    yield* s.act(['offer',2,'coin'],['listen',1.4,'huh'],['offer',1.4]);
    s.hold();
    s.hat={p:'crown',s:1,a:0};
    yield* s.act(['ready',1.6],['wide',1.8,'applause'],['high',1.6,'laugh'],['wave',1.8],['offer',1.6],['ready',1.4,'sigh']);
    s.hat=null;
    s.hold(['crown',.9]);
    yield* s.act(['offer',1],['crouch',1.2,'coin']);
    s.hold();
  },
  // It has been shut for years, so nobody is more surprised than the gull.
  *gull(s,chest) {
    const gull=s.add('bird',chest.x,chest.y-26,{s:.6,flap:10});
    s.play('gull-alarm');
    s.to(gull,{s:.85},.8);
    s.strike('wide');
    s.play('gasp');
    yield s.to(gull,{x:chest.x+70,y:chest.y-120},1.6);
    yield* s.act(['scan',s.to(gull,{x:1040,y:70},3.6)]);
    s.remove(gull);
    yield* s.act(['listen',1.6,'huh'],['crouch',1.4],['ponder',1.6],['ready',1.2,'laugh']);
  },
  *crab(s,chest) {
    const crab=addCrab(s,chest.x,chest.y-22,.8);
    crab.shadow=false;
    s.play('crab-castanet');
    yield* s.act(['wide',1.2,'gasp'],['crouch',1.6],['point',1.4,'huh']);
    yield s.to(crab,{x:chest.x-40*s.face,y:388},.8,{arc:16});
    crab.shadow=true;
    s.play('crab-walk');
    s.run(function*() {yield* crabWalk(s,crab,1010,11,436);s.remove(crab);}());
    yield* s.act(['wave',2,'hey'],['ready',1],['crouch',1.4],['ready',1.2,'laugh']);
  },
  *book(s) {
    s.hold(['book',.95]);
    yield* s.act(['offer',1.8,'huh'],['ready',1]);
    yield* s.act(['crouch',.7],['sit',2,'book-open'],['sit',4,'page-turn'],['sit',3,'laugh'],['sit',3,'page-turn'],['sit',1.4,'book-close'],['crouch',1.2,'wood-thump']);
    s.hold();
    yield* s.act(['ready',1]);
  },
};

pastimes.set('A chest in the water',{
  length:{relaxed:4,lively:3.2,wild:2.6},
  sand:[470,640],
  when:chestIsDue,
  *play(s) {
    const slow=unhurried(s), last=s.world.lastChest;
    const [tx,ty]=s.choose(chestSpots.filter(([x])=>x!==last?.x));
    yield* s.go(s.between(470,560),ground,1,.8);
    yield* s.act(['ready',2*slow],['scan',4*slow],['ready',2*slow,'hum']);
    const chest=yield* arrivals.tide(s,['trunk',chestSize]);
    yield* s.act(['listen',1.6],[pushPose(chest),1,'wood-thump'],['wide',1.6,'laugh']);
    yield* shoveChest(s,chest,(chest.x+tx)/2,(chest.y+ty)/2+6);
    yield* s.act(['ready',2.4*slow,'sigh']);
    yield* shoveChest(s,chest,tx,ty);
    s.hiddenKeepsakes.add('chest');
    s.world.chest={x:tx,y:ty,at:s.now(),until:s.now()+hours(20+s.random()*44),
      end:s.choose(chestEnds.filter(end=>end!==last?.end))};
    yield* s.act(['ready',1.6],['strike',.8,'wood-thump'],['ready',1.4,'hum']);
    yield* s.act(['crouch',1.6,'strain'],['crouch',1,'bonk']);
    chest.p='trunk-open';
    s.play('rope-creak');
    yield* s.act(['ready',1],['crouch',1.4,'shell-rattle']);
    yield* chestInside[s.world.inside ?? s.choose(Object.keys(chestInside))](s,chest);
    chest.p='trunk';
    yield* s.act(['crouch',1,'wood-thump'],['ready',1]);
    // It looks well there. He stands back, and then he sits down with it for a bit.
    const away=tx>560 ? -1 : 1;
    yield* s.go(tx+away*92,Math.min(ground,ty+22),-away,.8);
    yield* s.act(['ready',1.6],['wide',1.6,'sigh'],['ready',1],['crouch',.8],['rest',2.5,'hum'],['gaze',2.5]);
    yield* passTime(s,20*slow);
    yield* s.act(['crouch',.8],['ready',1]);
    s.remove(chest);
    s.hiddenKeepsakes.delete('chest');
  },
});

// He goes over and has another look inside, in case somebody has put something in it.
function* lookInTheChest(s) {
  const {x:cx,y:cy}=s.world.chest, side=cx>560 ? 1 : -1;
  yield* s.go(cx-side*roomBeside({p:'trunk-open',s:chestSize}),Math.min(ground,cy+14),side,.85);
  s.hiddenKeepsakes.add('chest');
  const chest=s.add('trunk',cx,cy,{s:chestSize,layer:'back',shadow:true});
  yield* s.act(['ready',1],['crouch',1.2,'strain']);
  chest.p='trunk-open';
  s.play('rope-creak');
  yield* s.act(['crouch',1.8],['ready',1.2,'huh'],['crouch',1.4,'wood-thump'],['listen',1.6]);
  chest.p='trunk';
  yield* s.act(['crouch',.9,'wood-thump'],['ready',1.4,s.choose(['hum','sigh','laugh'])]);
  s.remove(chest);
  s.hiddenKeepsakes.delete('chest');
}

// How it goes -----------------------------------------------------------------------

// Half of the painted chest, so it can come apart down the middle and fall outward on its corners.
const chestHalf=side=>(ctx,{x:px,y:py,s=1,a=0})=>{
  const corner=side*21*s;
  ctx.save();
  ctx.translate(px+corner,py);
  ctx.rotate(a);
  ctx.translate(-corner,0);
  ctx.beginPath();
  ctx.rect(side<0 ? -60 : 0,-80,60,100);
  ctx.clip();
  drawProp(ctx,'trunk',0,0,s,0,1,0);
  ctx.restore();
};

// Each one takes the chest away. "seen" is whether he is awake for it. What it gives back, if anything,
// is what he still has to do about it afterwards.
const chestGoes={
  // Salt water, sun and one sit too many.
  *breaks(s,chest,seen) {
    const side=chest.x>560 ? 1 : -1;
    if(seen) {
      yield* s.go(chest.x-side*roomBeside({p:'trunk-open',s:chestSize}),Math.min(ground,chest.y+14),side);
      yield* s.act(['ready',1.4,'hum'],['crouch',1.4,'strain']);
      chest.p='trunk-open';
      s.play('rope-creak');
      yield* s.act(['crouch',1.4],['listen',1.8,'huh']);
      chest.p='trunk';
      s.play('wood-thump');
      yield* s.act(['ready',1],['listen',1.4]);
    }
    for(let i=0;i<3;i++) {
      s.play('rope-creak');
      yield s.to(chest,{a:i%2 ? .05 : -.05},.35);
      yield s.to(chest,{a:0},.35);
      yield .5;
    }
    if(seen) {s.strike('wide');s.play('gasp');}
    s.remove(chest);
    const halves=[-1,1].map(way=>s.add('trunk',chest.x,chest.y,{s:chestSize,layer:'back',shadow:true,count:way,way,draw:chestHalf(way)}));
    s.play('crash');
    for(let i=0;i<4;i++) s.run(puff(s,chest.x-24+i*16,chest.y,.9));
    halves.forEach(half=>s.to(half,{a:half.way*1.5},.7));
    yield .8;
    s.play('wood-thump');
    const boards=[s.add('board',chest.x-12,chest.y+5,{s:.95,a:.12,layer:'back',shadow:true}),s.add('board',chest.x+15,chest.y+9,{s:.95,a:-.2,layer:'back',shadow:true}),
      s.add('cloth',chest.x+2,chest.y+3,{s:.8,layer:'back',shadow:true})];
    // Good wood, at least. He clears it away, now or when he wakes up and finds it.
    return function*() {
      yield* s.go(chest.x-side*74,Math.min(ground,chest.y+16),side);
      yield* s.act(['ready',1.6,'huh'],['offer',1.6],['ready',1.4,'sigh'],['crouch',1.3,'wood-drag']);
      boards.forEach(board=>s.remove(board));
      s.remove(halves[0]);
      s.hold(...boardsInHand);
      yield* s.act(['ready',.8]);
      yield* s.stash();
      yield* s.go(chest.x-side*38,Math.min(ground,chest.y+16),side);
      yield* s.act(['crouch',1.3,'wood-drag']);
      s.remove(halves[1]);
      s.hold(...boardsInHand);
      yield* s.act(['ready',.8,'grumble']);
      yield* s.stash();
    };
  },
  *saucer(s,chest,seen) {
    const ufo=s.add('ufo',1040,60,{s:1.05,bob:3});
    s.play('ufo');
    const hover=s.to(ufo,{x:chest.x,y:chest.y-190},seen ? 6 : 9);
    if(seen) {
      s.face=1;
      yield* s.act(['ready',1.2,'huh'],['scan',2.2],['wide',1.6,'gasp']);
      // Behind the palm is the safest place he knows.
      s.run(function*() {yield* s.go(palmStash.x,palmStash.y,1,2);s.hidden=true;}());
    }
    yield hover*.35;
    yield ()=>ufo.x<=chest.x+.5;
    yield 1;
    const beam=s.add('beam',ufo.x,ufo.y+10,{s:1.22,o:0,layer:'glow'});
    s.play('ufo-beam');
    yield s.to(beam,{o:1},1);
    yield 1.4;
    chest.shadow=chest.y;
    s.play('magic');
    yield s.to(chest,{y:chest.y-62,a:.3},2.6);
    // Small enough at the top for the hatch and for the beam.
    yield s.to(chest,{y:ufo.y+20,a:-.2,s:chestSize*.28},2.6);
    s.remove(chest);
    yield s.to(beam,{o:0},.6);
    s.remove(beam);
    s.play('radio-chirp');
    yield 1.2;
    s.play('whoosh');
    yield s.to(ufo,{x:-120,y:20},1.7);
    s.remove(ufo);
    yield 1.4;
    return null;
  },
  // Planned for weeks. Four to carry and one to give the orders.
  *gulls(s,chest,seen) {
    const top=chest.y-chestTop, posts=[[-17,0],[17,0],[-7,-3],[8,-3]];
    const flock=posts.map(([dx,dy],i)=>s.add('bird',1016+(i>>1)*36,60+(i%2 ? 1 : -1)*(18+(i>>1)*18),{s:.72,flap:8+i*.4,flip:-1,dx,dy}));
    const boss=s.add('bird',980,60,{s:.95,flap:7,flip:-1});
    s.play('gull-alarm');
    if(seen) s.run(s.act(['scan',2.6,'huh'],['point',1.8],['ready',1.4,'laugh'],['scan',2]));
    // In a wedge behind the boss, and then down one after the other.
    flock.forEach((gull,i)=>s.to(gull,{x:chest.x-38+(i>>1)*36,y:chest.y-118+(i%2 ? 1 : -1)*(18+(i>>1)*18)},4.4));
    yield s.to(boss,{x:chest.x-74,y:chest.y-118},4.4);
    s.play('bird');
    yield 1;
    for(const gull of flock) {
      s.to(gull,{x:chest.x+gull.dx,y:top+gull.dy},1.3);
      yield .45;
    }
    yield 1.2;
    s.play('gull-land');
    if(seen) s.run(s.act(['wide',1.4,'gasp'],['high',1.2,'hey'],['wave',1.2,'hey']));
    yield .8;
    const carry=s.run(function*() {while(true) {for(const gull of flock) {gull.x=chest.x+gull.dx;gull.y=chest.y-chestTop+gull.dy;}yield;}}());
    const lie=chest.y;
    chest.shadow=lie;
    s.play('gull-alarm');
    yield s.to(chest,{y:lie-16,a:-.08},1.1);
    // It is heavier than it looked on the plan.
    yield s.to(chest,{y:lie-2,a:.06},.7);
    s.play('wood-thump');
    yield .6;
    s.play('bird');
    if(seen) s.run(function*() {
      // He goes after it as far as there is any beach.
      yield* s.go(Math.max(290,chest.x-330),ground,-1,2);
      yield* s.act(['high',1.2,'hey'],['wave',1.4,'hey'],['high',1.1],['wave',1.6],['ready',1.4,'sigh']);
    }());
    yield s.to(chest,{y:lie-54,a:-.05},2);
    for(const gull of flock) gull.flip=-1;
    s.to(boss,{x:-150,y:40},6.4);
    yield s.to(chest,{x:-90,y:92,a:.08},7);
    s.stop(carry);
    for(const thing of [...flock,boss,chest]) s.remove(thing);
    yield 1;
    return null;
  },
  // Something very large has been thinking about that chest.
  *tentacles(s,chest,seen) {
    const line=430, base=chest.x+20;
    const near=s.add('tentacle',base,line+150,{s:1.5,clip:line,ripple:true});
    const far=s.add('tentacle',chest.x-62,line+120,{s:1.15,flip:-1,clip:line,ripple:true});
    s.play('whale-low');
    if(seen) {s.face=chest.x>s.x ? 1 : -1;s.run(s.act(['listen',1.8,'huh'],['scan',2]));}
    yield s.to(near,{y:line+74},2.6);
    s.play('splash-big');
    if(seen) s.run(function*() {
      yield* s.act(['wide',1.3,'gasp'],['high',1,'hey']);
      const safe=chest.x>560 ? 400 : chest.x>400 ? 680 : 600;
      yield* s.go(safe,382,chest.x>safe ? 1 : -1,2);
      yield* s.act(['wide',1.2,'gasp'],['crouch',1.6],['raise',2.2],['crouch',2]);
    }());
    s.to(far,{y:line},2.4);
    yield s.to(near,{y:line},2.2);
    yield 1.2;
    // It pats the lid first, to be sure.
    for(let i=0;i<2;i++) {
      yield s.to(near,{a:-.12},.35);
      s.play('wood-thump');
      yield s.to(near,{a:0},.45);
    }
    yield .8;
    s.play('wood-drag');
    s.to(chest,{a:-.12},.8);
    yield s.to(near,{a:-.1},.8);
    // It goes down with what it holds.
    s.to(near,{a:.06,y:line+46},3.2);
    s.to(chest,{x:chest.x+6,y:400},3.2);
    yield 2.2;
    chest.layer=undefined;
    yield 1;
    chest.shadow=false;
    s.play('splash-big');
    chest.clip=line;
    chest.ripple=true;
    s.to(chest,{y:line+46,a:.3},2.8);
    s.to(near,{y:line+165},3);
    s.to(far,{y:line+130},2.6);
    yield 3;
    for(const thing of [chest,near,far]) s.remove(thing);
    s.play('drip');
    yield 1.6;
    return null;
  },
};

pastimes.set('Somebody wants the chest',{
  length:{relaxed:3.5,lively:2.8,wild:2.4},
  sand:[530,640],
  when:chestIsGoing,
  *play(s) {
    const slow=unhurried(s), {x:cx,y:cy,end}=s.world.chest ?? {x:690,y:360,end:'gulls'};
    const asleep=s.chance(s.darkness>.5 ? .6 : .3);
    s.hiddenKeepsakes.add('chest');
    const chest=s.add('trunk',cx,cy,{s:chestSize,layer:'back',shadow:true});
    const finish=()=>{
      s.world.chest=null;
      s.world.lastChest={x:cx,end};
      s.world.nextChest=s.now()+hours(36+s.random()*60);
      s.hiddenKeepsakes.delete('chest');
    };
    let after=null;
    if(asleep) {
      // Near his light at night, and never right in front of the chest.
      let bed=bedside(s,cx>440 ? 430 : 560);
      if(Math.abs(bed-cx)<84) {
        // On the other side of it when his light has this one.
        const lamp=s.world.nightLight, lit=lamp && !lamp.held ? nightFoot(lamp).x : -999, sides=cx>480 ? [cx-100,cx+100] : [cx+100,cx-100];
        bed=sides.find(at=>at>370 && at<640 && Math.abs(at-lit)>=80) ?? sides[0];
      }
      const cover=sleepCover(s), size=sleepCovers[cover];
      yield* s.stash([cover,size]);
      yield* s.go(bed,386,1,.85);
      yield* s.act(['ready',1],['high',1.6,'yawn'],['crouch',.8],['sit',1.6]);
      s.hold();
      s.lying={pose:'belly',cover};
      s.play('cloth');
      yield 1.2;
      const z=s.run(snore(s));
      yield s.between(12,20)*slow;
      after=yield* chestGoes[end](s,chest,false);
      finish();
      yield s.between(12,20)*slow;
      s.stop(z);
      s.quietly=true;
      yield* s.act(['sit',.2,'yawn']);
      s.lying=null;
      s.hold([cover,size]);
      yield* s.act(['sit',2],['ready',1],['high',1.8,'yawn']);
      yield* s.stash();
      // Good morning. Something is different.
      const side=cx>560 ? 1 : -1;
      yield* s.go(cx-side*(after ? 74 : 44),Math.min(ground,cy+16),side,.9);
      yield* s.act(['ready',2],['listen',1.6,'huh'],['crouch',1.8],['ready',1],['scan',2.4],['offer',1.6],['ready',1.4,'sigh']);
    } else {
      const way=cx>480 ? -1 : 1;
      yield* s.go(cx+way*118,384,-way,.85);
      yield* s.act(['ready',1.4],['crouch',.8],['rest',2.4,'hum']);
      yield* passTime(s,8*slow);
      yield* s.act(['crouch',.8],['ready',1.2]);
      after=yield* chestGoes[end](s,chest,true);
      finish();
      // Wherever he ran to, he has to come and see for himself.
      yield ()=>!s.walking;
      s.hidden=false;
      if(!after) {
        yield* s.go(cx+way*44,Math.min(ground,cy+16),-way,.8);
        yield* s.act(['scan',2],['crouch',1.8,'huh'],['ready',1],['offer',1.8],['wave',1.8],['ready',1.4,'sigh']);
      }
    }
    if(after) yield* after();
    yield* s.go(440,386,1,.8);
    yield* s.act(['ready',1],['crouch',.8],['rest',2,'sigh']);
    yield* passTime(s,10*slow);
    yield* s.act(['crouch',.8],['ready',1]);
  },
});
