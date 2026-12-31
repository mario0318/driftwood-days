'use strict';

// Long scenes. The short stories are fixed timelines. These are played live by a
// script that walks him about, waits, and lets small things happen while he is
// busy, so a twenty minute fishing trip never runs the same way twice.
//
// A script is a generator. It yields a number to wait that many seconds, or a
// function to wait until that is true. scene.run() plays another script alongside.

const pastimes = new Map();

// How long a scene means to take, which some scripts pace themselves by.
// Easy, the default, takes nine tenths of the length a little under three tenths of the way from relaxed to lively.
function minutesFor(title,pace) {
  const {relaxed,lively,wild}=pastimes.get(title).length;
  return pace>=1 ? relaxed : pace>=.7 ? .9*(relaxed+(lively-relaxed)*.28) : pace>=.55 ? lively : wild;
}

// What stays on the island from one scene to the next, and from one launch to the next.
const emptyWorld = () => ({fish:0,treasure:null,tablet:0,vanity:false,trunk:false,drops:0,
  // His collection (camp.js), the costumes he has been through, and when the next of each is due.
  finds:['shells','coconuts'],nextFind:0,
  // The chest on the sand (sea-chest.js), how the last one went, and when the sea brings another.
  chest:null,lastChest:null,nextChest:0,worn:[],nextCostume:0,party:false,
  // What he was in the middle of when the screensaver closed, and what was lying about.
  scene:null,left:[],
  // How far his hut has got and when he works on it next, and the last thing he drew in the sand.
  hut:0,nextHut:0,drawing:null,nightLight:null,lastNightMethod:null,lastNightSpot:0,nextDisco:0,
  // When he is sleepy again, and what he dreamt of last (sleepy and dreamFrom).
  nextNap:0,dreamt:[],
  // When the last far storm began (far-storm.js).
  storm:0});
let islandWorld = emptyWorld();

// Standing places at the back of the beach, behind everything he does.
// The mirror is not one of them. It lives behind the palm until he wants it.
// Up the beach, clear of the way to the palm and of everything he drags along it.
const keepsakes = {treasure:[400,344]};
const keepsakeSize = {treasure:.92,trunk:.95,vanity:.96};

function drawKeepsakes(ctx,world,except,visible=()=>true) {
  const standing=Object.entries(keepsakes).filter(([name])=>Number.isFinite(world[name])).map(([name,[px,py]])=>[name,name,px,py]);
  if(world.chest) standing.push(['chest','trunk',world.chest.x,world.chest.y]);
  for(const [name,p,px,py] of standing) if(!except?.has(name) && visible(py)) {
    castProp(ctx,p,px,py,keepsakeSize[p]);
    drawProp(ctx,p,px,py,keepsakeSize[p],0,1,0);
  }
}

// How he pushes or pulls: arms drawn in, arms out, and how far his feet slip with it. What is lower than his hips he has to bend for.
// Towards him is another matter: he leans back on a rope. No picture belongs to both.
const haulPoses={tall:['push-brace','push-lean',2.5],low:['bend-deep','rising',7],pull:['pull-heave','pull-reach',5]};
const haulWay=(low,pulls)=>pulls ? 'pull' : low ? 'low' : 'tall';
const haulReach=(low,which=0,pulls=false)=>{const {palm,fist}=poseGrips[storyPoses[haulPoses[haulWay(low,pulls)][which]].join('')];return (pulls ? fist : palm ?? fist)[0];};
// The rope from what he pulls to his front fist, how high it is tied, and where his other fist has it (tools/bake-pull.py).
const pullRope={long:30,high:.42,other:{'pull-reach':[-10.2,-39],'pull-heave':[-15,-39.2]}};
function drawRope(ctx,points) {
  ctx.save();
  ctx.lineCap=ctx.lineJoin='round';
  for(const [color,wide,dash] of [['#4b3220',2.9,[]],['#dcc08a',1.7,[]],['#a8854e',1.1,[1.1,2.6]]]) {
    ctx.strokeStyle=color;ctx.lineWidth=wide;ctx.setLineDash(dash);
    for(const line of points) {
      ctx.beginPath();ctx.moveTo(...line[0]);
      if(line.length===3) ctx.quadraticCurveTo(...line[1],...line[2]);else ctx.lineTo(...line[1]);
      ctx.stroke();
    }
  }
  ctx.restore();
}
// Once round the thing. The knot is on the side he pulls from.
function ropeRound(thing,side) {
  const art=paintedObjects.get(thing.p), s=Math.abs(thing.s), y=thing.y-art.displayHeight*s*pullRope.high;
  const left=thing.x-art.displayWidth*art.anchorX*s+1.5, right=thing.x+art.displayWidth*(1-art.anchorX)*s-1.5;
  return {left:[left,y],right:[right,y],knot:side>0 ? [right,y] : [left,y]};
}
// He walks over these and not round them.
const walkedOn=new Set(['palm-mat','rug','towel']);

function createPastime(title,{rig,world,pace=1,darkness=0,skyHour,evenings=true,rain=0,skyTime,storm,moon=.5,random=Math.random,mark,palm,wear,leftovers=[],startedAt=Date.now()}) {
  const threads=[], tweens=[], things=[], cues=[], leaving=[];
  // When he last had each thing in his hand.
  const heldAt=new Map(), lastHeld={at:p=>heldAt.get(p) ?? -9};
  const scene={
    title,world,pace,darkness,skyHour,evenings,rain,moon,random,mark,palm,
    t:0,tick:0,pose:'ready',poseAt:0,face:1,held:[],hat:null,lying:null,breathAt:null,hidden:false,walking:false,
    dx:0,dy:0,lineOut:false,float:null,done:false,palmPassing:false,hiddenKeepsakes:new Set(),
    things,cues,leftovers,costume:null,
    heading:()=>rig.controller.facing,
    // How far the raft has slid off the beach. A thing with `on` rides at that spot on the raft.
    raft:{x:0},
    // The most rain there will be in the next so many seconds. He knows his sky, and by the clock of the scene the answer is
    // the same when it is picked up again.
    rainWithin(seconds) {
      if(!Number.isFinite(skyTime) || typeof weatherAt!=='function') return rain;
      let most=0;
      for(let ahead=0;ahead<=seconds;ahead+=5) most=Math.max(most,weatherAt(skyTime+scene.t+ahead).rain);
      return most;
    },
    // How long the storm on the horizon has been there (far-storm.js), below 0 if it is still to come, or null.
    storm,stormAge:()=>Number.isFinite(storm) && Number.isFinite(skyTime) ? skyTime+scene.t-storm : null,
    // What this scene puts in his way for a while, as in standingOn (nightfall.js).
    standing:[],
  };
  const {ticksPerSecond,tickAt}=sceneCheckpoint;
  scene.now=()=>Math.floor(startedAt+scene.tick*1000/ticksPerSecond);
  // What the audience sees. Scripts push him about in steps and turn him round in one go, and here that becomes a movement:
  // his body follows its steps, and he swings through the front view.
  const seen={dx:0,dy:0,face:null,turnedAt:-9,book:null,turnedFrom:null};
  const uprightBooks=new Set(['hands','play','moveArms']);
  function follow() {
    for(const {p} of scene.held) heldAt.set(kin(p),scene.t);
    for(const axis of ['dx','dy']) {
      // "haste" is how far he may get in one step. Only a fall or a rocket needs more than the usual.
      const left=scene[axis]-seen[axis], most=scene.haste ?? 1.6;
      seen[axis]+=Math.abs(left)<.02 ? left : Math.max(-most,Math.min(most,left*.24));
    }
    // The walking pictures turn him themselves.
    if(scene.walking || seen.face===null) seen.face=scene.walking ? null : scene.face;
    else if(seen.face!==scene.face) {seen.face=scene.face;seen.turnedAt=scene.t;seen.turnedFrom=seen.book;}
  }
  let legStart=0, arrived=true, travel={arrivedAt:0,moving:false}, going=null;
  let lastSound=0;

  // What he picks up travels from the sand into his hand, and what he puts down travels out of it, however the
  // script says so. This is only about where it is painted for a moment. Scripts and their dice never see it.
  const handOver=.3, gone=[], dropped=[];
  const takeUp=item=>{
    const from=item.t===scene.t && !item.from && (gone.find(old=>old.p===item.p && !old.taken && scene.t-old.t<.02) ?? offHead(item.p));
    if(from) {item.from=from;from.taken=true;from.waits=from.worn && canRaise() ? raising : 0;}
  };
  const putDown=before=>{
    for(const {p,at} of before) if(at && scene.t-at.t<.2 && !scene.held.some(item=>item.p===p)) {
      dropped.push({...at,p,t:scene.t});
      if(dropped.length>6) dropped.shift();
      for(const thing of things) setDown(thing);
    }
  };
  // A hat goes up to his head in his raised hand, and comes off it the same way.
  const raising=.1, seating=.24, lifting=.16;
  let hatOn=null, onHead=null;
  const canRaise=()=>!scene.hidden && !scene.lying && !scene.walking && upright.has(scene.pose) && !['ground','moveDown','moveRest'].includes(seen.book);
  const noteHat=()=>{
    if(scene.hat && hatOn?.hat!==scene.hat) {const from=comesFrom();hatOn={hat:scene.hat,t:scene.t,from,raised:Boolean(from) && canRaise()};}
  };
  // While one is on its way there or back that hand is up, whatever the script has him do next.
  const handAtHat=()=>{
    if(!canRaise()) return false;
    noteHat();
    return scene.hat && hatOn.raised && scene.t-hatOn.t<raising+seating || scene.held.some(({from,t,o})=>!o && from?.worn && scene.t-t<from.waits+lifting);
  };
  const offHead=p=>onHead?.p===p && scene.hat?.p!==p && scene.t-onHead.t<.1 ? onHead : undefined;
  const setDown=thing=>{
    // What he throws leaves the hand that threw it, not the one he drew back.
    if(thing.from || thing.thrown || scene.t-thing.born>.02 || scene.hidden) return;
    const from=dropped.findIndex(({p,x,y,t})=>p===thing.p && scene.t-t<.02 && Math.hypot(x-thing.x,y-thing.y)<90);
    const hat=offHead(thing.p);
    if(from<0 && !hat) return;
    thing.from=from<0 ? hat : dropped.splice(from,1)[0];
    thing.start={x:thing.x,y:thing.y};
  };
  const handedOver=(t,seconds=handOver)=>1-ease((scene.t-t)/seconds);

  Object.assign(scene,{
    run(script) {
      const thread={script,wake:0,until:null,done:false};
      threads.push(thread);
      return thread;
    },
    stop(thread) {if(thread) {thread.done=true;thread.script.return();}},
    strike(name) {
      if(name===scene.pose) return;
      // Down to the sand and up again he always goes through a bend, also when nobody asked for a move.
      scene.move=typeof standardMove==='function' && heightOf(scene.pose)!==heightOf(name) ? standardMove(scene.pose,name,scene.held.length>0,1) : null;
      scene.pose=name;
      scene.poseAt=scene.t;
    },
    play(cue) {
      if(cue) {
        cues.push([scene.t,cue]);
        lastSound=scene.t;
      }
    },
    // [pose, seconds, sound, optional named movement] one after the other.
    *act(...steps) {
      for(const [name,seconds,cue,action] of steps) {
        const before=scene.pose;
        scene.strike(name);
        if(before!==name && typeof standardMove==='function')
          scene.move=standardMove(before,name,scene.held.length>0,seconds,scene.held[0]?.p,action);
        scene.play(cue);
        yield seconds;
      }
    },
    chance:p=>random()<p,
    between:(a,b)=>a+random()*(b-a),
    choose:list=>list[Math.floor(random()*list.length)],
    add(p,px,py,extra={}) {
      const thing={p,x:px,y:py,s:1,a:0,o:1,born:scene.t,...extra};
      things.push(thing);
      setDown(thing);
      return thing;
    },
    remove(thing) {
      const at=things.indexOf(thing);
      if(at<0) return;
      things.splice(at,1);
      if(thing.o>.5 && !comesAndGoes(thing)) leaving.push({thing:{...thing},at:scene.t});
      gone.push({p:thing.p,x:thing.x,y:thing.y,s:thing.s,a:thing.a,t:scene.t});
      if(gone.length>6) gone.shift();
      for(const item of scene.held) takeUp(item);
    },
    // Glides a thing to new values and gives back how long that takes.
    to(thing,values,seconds,{arc=0,smooth=true}={}) {
      // An arc goes up from the way and comes back to it, also when only the way across is given.
      if(arc && values.y===undefined) values={...values,y:thing.y};
      for(let i=tweens.length-1;i>=0;i--) if(tweens[i].thing===thing) {
        // Two orders in the same instant are both meant: the first keeps what the second does not name.
        const {start,values:first}=tweens[i], kept=start===scene.t ? Object.keys(first).filter(key=>!(key in values)) : [];
        if(kept.length) {tweens[i].values=Object.fromEntries(kept.map(key=>[key,first[key]]));globalThis.bothMeant?.(scene.t,thing.p,kept);}
        else tweens.splice(i,1);
      }
      const from={};
      for(const key in values) from[key]=thing[key] ?? 0;
      // Animals look where they are going.
      const {looks}=typeof creatureStandard==='undefined' ? {} : creatureStandard[thing.p] ?? {};
      if(looks && Math.abs((values.x ?? thing.x)-thing.x)>14) thing.flip=Math.sign(values.x-thing.x)*looks*(Math.sign(thing.s) || 1);
      tweens.push({thing,from,values,start:scene.t,seconds,arc,smooth});
      return seconds;
    },
    hold(...items) {
      const before=scene.held;
      scene.held=items.map(([p,s=1,a=0,o])=>({p,s,a,o}));
      putDown(before);
      for(const item of scene.held) if(!before.some(({p})=>p===item.p)) {item.t=scene.t;takeUp(item);}
    },
    // The same for something that is no thing of this scene, such as the night light: where it was until now.
    pickedUp(from) {gone.push({a:0,...from,t:scene.t});if(gone.length>6) gone.shift();},
    release() {const held=scene.held;scene.held=[];putDown(held);return held;},
    // In the water he goes where the script takes him, and his arms do the rest. scene.swim says how he lies in it.
    swimTo(px,py,seconds,smooth=false) {return scene.to(rig.controller,{x:px,y:py},seconds,{smooth});},
    *go(px,py=ground,face=1,speed=1) {
      scene.strike('ready');
      // He sets off from where he stands, not from where he stood before he was dragged along.
      rig.controller.x+=seen.dx;
      seen.dx=0;
      scene.dx=scene.dy=0;
      if(typeof clearOfLight==='function') px=clearOfLight(world,px,py,face);
      if(Math.hypot(rig.controller.x-px,rig.controller.y-py)<2) {scene.face=face;return;}
      // He gets up before he sets off.
      if(scene.move && scene.poseAt===scene.t) yield scene.move.duration;
      legStart=scene.t;
      arrived=false;
      going=face;
      scene.walking=true;
      rig.controller.facing=scene.face;
      // Round everything on the sand by itself: what stands there for days, and what this scene has put down or invited.
      rig.begin(px,py,speed,face,[...(typeof standingOn==='function' ? [...standingOn(world,scene.hiddenKeepsakes),
        ...lyingThings(things.filter(({p,o,shadow,behind,ripple})=>(shadow===true || Number.isFinite(shadow)) && o>.5 && !behind && !ripple && !walkedOn.has(p)))] : []),...scene.standing]);
      travel={arrivedAt:null,moving:true};
      yield ()=>arrived;
      scene.face=face;
      scene.poseAt=scene.t;
      // How he got up before he set off is over. Without this he would bend again on arriving.
      scene.move=null;
      if(scene.x>260 || scene.y>370) scene.palmPassing=false;
    },
    // With both hands on something heavy that stands before him, to px,py: he shoves it as far as his arms go and steps up to it,
    // or he draws it to him and steps back. It goes no farther than his hands do, and while he steps it stands still.
    // `edge` is how far its near side is from its middle, `each` puts the rest of it where it belongs.
    // `level` says how far up the sand he is at each x, when that is not simply a straight line.
    *haul(thing,px,py,edge,low,each=()=>{},level) {
      const him=rig.controller, {face}=scene, x0=him.x, y0=him.y, total=Math.abs(px-x0), way=Math.sign(px-x0), pushes=way===face;
      const [drawnIn,out,slip]=haulPoses[haulWay(low,!pushes)], reach=which=>haulReach(low,which,!pushes), arms=reach(1)-reach(0);
      // Whole shoves only, so that he ends as he began.
      const shoves=Math.max(1,Math.ceil(total/(arms+slip))), stride=total/shoves, step=stride*slip/(arms+slip), shift=stride-step;
      const near=pushes ? reach(0) : reach(1)-shift, far=near+shift;
      const part=function*(pose,seconds,from,to,reachFrom,reachTo) {
        scene.strike(pose);
        const began=scene.t;
        let p=0;
        while(p<1) {
          yield;
          p=Math.min(1,(scene.t-began)/seconds);
          const e=ease(p), gone=mix(from,to,e);
          him.x=x0+way*gone;
          him.y=level ? level(him.x) : mix(y0,py,gone/Math.max(1,total));
          // It is at his hands as soon as they are there.
          thing.x=him.x+face*(edge+mix(reachFrom,reachTo,from===to || Math.abs(reachTo-reachFrom)>Math.abs(to-from)+.1 ? ease(Math.min(1,p*2)) : e));
          each(thing);
        }
      };
      for(let i=0;i<shoves;i++) {
        const gone=i*stride, at=gone+step, next=gone+stride;
        if(pushes) {yield* part(out,.26,gone,at,near,far);yield* part(drawnIn,.2,at,next,far,near);}
        else {yield* part(drawnIn,.42,gone,at,far,near);yield* part(out,.28,at,next,near,far);}
      }
    },
    // Round the back of the palm, where he keeps everything.
    *stash(...items) {
      if(palm.route===2) scene.palmPassing=true;
      yield* scene.go(palm.x,palm.y,palm.route===2 ? -1 : 1);
      scene.hidden=true;
      scene.hold();
      scene.play('palm-rustle');
      yield .7;
      scene.hold(...items);
      yield .45;
      scene.hidden=false;
    },
    dress(name) {wear?.(name);},
    ready:name=>wear?.(name,true),
  });
  Object.defineProperties(scene,{x:{get:()=>rig.controller.x},y:{get:()=>rig.controller.y}});

  const main=scene.run(pastimes.get(title).play(scene));

  function step() {
    if(!arrived) {
      travel=rig.advance(scene.t-legStart);
      if(travel.arrivedAt!==null) {
        arrived=true;
        scene.walking=false;
        rig.controller.facing=1;
        travel={arrivedAt:travel.arrivedAt,moving:false};
        scene.face=going;
      }
    }
    for(let i=tweens.length-1;i>=0;i--) {
      const {thing,from,values,start,seconds,arc,smooth}=tweens[i];
      // Rounding may leave it a hair short of its end. Then it would come back after the script has moved on.
      const raw=Math.min(1,(scene.t-start+1e-9)/Math.max(.001,seconds)), p=smooth ? ease(raw) : raw;
      for(const key in values) thing[key]=mix(from[key],values[key],p);
      if(arc) thing.y-=Math.sin(Math.PI*raw)*arc;
      if(raw>=1) tweens.splice(i,1);
    }
    const activeThreads=threads.length;
    for(let i=0;i<activeThreads;i++) {
      const thread=threads[i];
      for(let turns=0;!thread.done && turns<50;turns++) {
        if(scene.t+1e-9<thread.wake || thread.until && !thread.until()) break;
        thread.until=null;
        const {value,done}=thread.script.next();
        if(done) {thread.done=true;break;}
        if(typeof value==='function') thread.until=value;
        else thread.wake=scene.t+(value ?? 0);
      }
    }
    for(let i=threads.length-1;i>=0;i--) if(threads[i].done) threads.splice(i,1);
    if(main.done) scene.done=true;
    if(typeof rainedOut==='function') {
      const lamp=world.nightLight, rain=Number.isFinite(skyTime) && typeof weatherAt==='function' ? weatherAt(skyTime+scene.t).rain : 0;
      if(rainedOut(world,rain)) {
        scene.play('fizz');
        scene.run(steam(scene,nightFoot(lamp)));
      }
    }
    daydream();
    follow();
  }

  // Nobody sits and stares. If a script leaves him awake with empty hands and nothing to do, he looks
  // about, sighs or hums until it wants him again. This goes by the clock and never throws the
  // script's dice, so a scene that is picked up again still plays the same way.
  let lastGlance=-1;
  function daydream() {
    scene.glance=null;
    const still=scene.t-scene.poseAt, upright=scene.pose==='ready';
    if(scene.walking || scene.hidden || scene.lying || scene.breathAt!==null || scene.held.length || scene.lineOut || still<3.5 ||
      !upright && !['sit','rest'].includes(scene.pose)) return;
    const slot=Math.floor((still-3.5)/3.2), into=(still-3.5)%3.2;
    const roll=n=>{const v=Math.sin(slot*12.9898+Math.floor(scene.poseAt*10)*.7183+n*78.233)*43758.5453;return v-Math.floor(v);};
    if(!things.some(({rests})=>rests)) {
      if(!upright) scene.glance=['gaze','ponder','rest'][(slot+Math.floor(roll(1)*2))%3];
      else if(slot%2===0 && into<2.2) scene.glance=roll(1)<.7 ? 'scan' : 'offer';
    }
    const id=Math.floor(scene.poseAt*10)*1000+slot;
    if(id!==lastGlance) {
      lastGlance=id;
      // A man alone is quiet most of the time.
      if(scene.t-lastSound>9 && roll(3)<.4) scene.play(['hum','sigh','huh','whistle','mutter'][Math.floor(roll(2)*5)]);
    }
  }

  let started=false;
  scene.advance=time=>{
    if(!started) {started=true;step();}
    const target=tickAt(time);
    while(!scene.done && scene.tick<target) {
      scene.t=++scene.tick/ticksPerSecond;
      // How far the wind has gone through his cape. Added up step by step: speed times time would race when the speed changes.
      scene.flutter=(scene.flutter ?? 0)+(2.2+(scene.gale ?? .35)*4)/ticksPerSecond;
      rig.carry?.(scene.held.length>0);
      step();
    }
    return travel;
  };

  // The same description of him that the short stories give the stage.
  scene.story=()=>{
    // The painting called "sit" has both hands cupped. With nothing in them he rests them on his knees.
    // He never bends or crouches behind the palm. He goes in, and he comes out.
    const behindPalm=rig.controller.x<262 && (rig.controller.y<=350 || scene.palmPassing && rig.controller.y<370) && !scene.lying;
    const target=scene.pose==='sit' && !scene.held.length && !scene.lapFull ? 'rest' : scene.pose;
    let move=scene.move;
    if(scene.hat && typeof hatSafeMove==='function') move=hatSafeMove(move,scene.hat.p);
    const shown=behindPalm ? 'ready' : handAtHat() ? 'wave' : scene.glance ?? (typeof movePicture==='function' ? movePicture(move,scene.t-scene.poseAt,target) : target);
    const pose=storyPoses[shown], [book,frame]=pose, [handX,handY]=grips[book][frame];
    const turnTime=typeof standardMoves==='undefined' ? .11 : standardMoves.turn.frames[0][1];
    const turning=scene.t-seen.turnedAt<turnTime && (uprightBooks.has(book) || uprightBooks.has(seen.turnedFrom)) && !scene.held.length && !scene.lying && !scene.hidden && !scene.walking;
    seen.book=book;
    return {kind:'pastime',pastime:scene,pose,poseName:shown,grip:[handX*scene.face,handY],time:scene.t,elapsed:scene.t,
      lean:0,face:scene.face,turning,dx:seen.dx,dy:seen.dy,extra:null,sincePose:scene.t-scene.poseAt,
      head:storyHeads[turning ? 'ready' : shown],lying:scene.lying,riders:things.filter(({rests})=>rests),hasRod:scene.held.some(({p})=>p==='rod'),lineOut:scene.lineOut};
  };

  // Nothing is suddenly there and nothing is suddenly gone. A script only says what lies where, and this lets a small thing
  // take a moment and brings an animal up out of the sea or down into it. Only the drawing knows about it.
  const shown=new WeakMap(), taking=.2, surfacing=1.1, waterline=408;
  const kin=p=>p.replace('-open','').replace(/^gull-rest$/,'bird').replace(/^mat-roll$/,'palm-mat');
  const inView=({x:px,y:py})=>px>-20 && px<980 && py>-20 && !(px<262 && py<400);
  const alike=(thing,other)=>other!==thing && kin(other.p)===kin(thing.p) && Math.hypot(other.x-thing.x,other.y-thing.y)<60;
  const swims=thing=>thing.p in creatureStandard && !['bird','gull-rest'].includes(thing.p) && thing.y>=waterline && !thing.clip;
  function comesAndGoes(thing) {
    return typeof sceneEffects==='undefined' || typeof creatureStandard==='undefined' || sceneEffects.has(thing.p) || thing.p==='bobber' ||
      thing.layer==='glow' || thing.clip || !inView(thing);
  }
  const inHand=thing=>scene.held.some(({p})=>kin(p)===kin(thing.p)) || Boolean(scene.hat && kin(scene.hat.p)===kin(thing.p));
  function softened(thing) {
    let state=shown.get(thing);
    if(!state || Math.hypot(thing.x-state.x,thing.y-state.y)>90) {
      const fresh=state ? true : scene.t-thing.born<.1 && scene.t>.2;
      const carriesOn=!fresh || comesAndGoes(thing) || inHand(thing) || scene.t-lastHeld.at(kin(thing.p))<.3 ||
        things.some(other=>alike(thing,other) && shown.has(other)) || leaving.some(({thing:other})=>alike(thing,other));
      state={at:carriesOn ? -9 : scene.t,rises:swims(thing)};
      shown.set(thing,state);
    }
    state.x=thing.x;state.y=thing.y;
    const age=scene.t-state.at;
    if(age>=(state.rises ? surfacing : taking)) return thing;
    return state.rises ? partlyUnder(thing,ease(age/surfacing)) : {...thing,o:thing.o*ease(age/taking)};
  }
  function partlyUnder(thing,above) {
    const art=paintedObjects.get(thing.p);
    if(!art) return thing;
    const tall=art.displayHeight*Math.abs(thing.s), foot=thing.y+tall*(1-art.anchorY);
    return {...thing,y:thing.y+(1-above)*(tall+4),clip:foot,ripple:true,shadow:false};
  }
  // What a script has taken away and he hasn't picked up.
  function paintLeaving(ctx) {
    for(let i=leaving.length-1;i>=0;i--) {
      const {thing,at}=leaving[i], sinks=swims(thing), age=scene.t-at;
      if(age<0 || age>=(sinks ? surfacing : taking) || inHand(thing) || things.some(other=>alike(thing,other))) {leaving.splice(i,1);continue;}
      paintThing(ctx,sinks ? partlyUnder(thing,1-ease(age/surfacing)) : {...thing,o:thing.o*(1-ease(age/taking))});
    }
  }
  Object.assign(scene,{softened,leaving});
  const paint=(ctx,thing)=>paintThing(ctx,softened(thing));
  function paintThing(ctx,thing) {
    if(thing.from) {
      // A short way down takes less time than a long one, or it would float.
      // And what goes a long way aside takes longer than what he sets down before him.
      const {from,start}=thing, low=start.y-from.y, part=handedOver(from.t,low>0 ? Math.min(handOver,Math.max(.15,Math.abs(start.x-from.x)/230,.45*Math.sqrt(low/45))) : handOver);
      if(part>0) {
        // Its shadow waits on the sand where it is going.
        const level=!thing.shadow ? thing.shadow : typeof thing.shadow==='number' && thing.shadow>10 ? thing.shadow :
          start.y+(thing.draw ? 0 : propFoot(thing.p,thing.s,thing.a));
        paintThing(ctx,{...thing,from:null,shadow:level,lifted:true,x:thing.x+(from.x-start.x)*part,y:thing.y+(from.y-start.y)*part,
          s:mix(thing.s,Math.abs(from.s),part)});
        return;
      }
    }
    if(thing.inPalm) {
      // It is caught in the leaves, or on its way there, and goes with them.
      const [dx,dy]=palmSway(thing.x,thing.y);
      thing={...thing,x:thing.x+dx,y:thing.y+dy};
    }
    const {p,x:px,y:py,s,a,o,flip=1,clip,ripple,flap,shadow,bob=0,lifted=false}=thing;
    if(o<=.01) return;
    // Half a piano: only the lower part of it is still standing.
    const standing=thing.keep===undefined ? null : pen=>{pen.beginPath();pen.rect(-120,2-88*Math.abs(s)/1.1*thing.keep,240,200);pen.clip();};
    const beat=scene.t-thing.born;
    const sway=bob ? Math.sin(beat*2.1)*bob : 0;
    if(thing.rests && !scene.lying) perchShadow(ctx,px,py+.6,s*thing.rests,o);
    if(shadow && !(clip && clip<py)) {
      const level=typeof shadow==='number' && shadow>10 ? shadow : undefined;
      if(standing) castShadow(ctx,[p,s.toFixed(2),thing.keep].join('|'),pen=>{standing(pen);drawProp(pen,p,0,0,s,a,1,0);},px,py,{level,opacity:o});
      else if(thing.draw) castShadow(ctx,[p,s.toFixed(2),a.toFixed(2),thing.count ?? ''].join('|'),pen=>thing.draw(pen,{...thing,x:0,y:0,o:1},0),px,py,{level,lifted,opacity:o});
      else castProp(ctx,p,px,py,s*flip,a*flip,{level,lifted,opacity:o,contact:thing.contact!==false});
    }
    ctx.save();
    if(clip) {ctx.beginPath();ctx.rect(0,0,width,clip);ctx.clip();}
    if(standing) {ctx.translate(px,py);standing(ctx);ctx.translate(-px,-py);}
    if(flap) {
      const beatAt=Math.sin(beat*flap);
      ctx.translate(px,py+sway-beatAt*2.5);
      ctx.scale(1,1+beatAt*.2);
      drawProp(ctx,p,0,0,s*flip,a*flip,o,beat*9,thing.eaten);
    } else if(thing.draw) {
      ctx.globalAlpha*=o;
      thing.draw(ctx,thing,beat);
    } else if(p==='ship') drawShip(ctx,px,py,s*flip,a*flip,o,beat,bob);
    else if(shadow===true) layFlat(ctx,p,px,py,s*flip,a*flip,py+propFoot(p,s*flip,a*flip),()=>drawProp(ctx,p,px,py+sway,s*flip,a*flip,o,beat*11,thing.eaten));
    else drawProp(ctx,p,px,py+sway,s*flip,a*flip,o,beat*11,thing.eaten);
    ctx.restore();
    if(ripple) {ctx.save();ctx.globalAlpha*=o;waterfallRipples(px,clip ?? py,beat);ctx.restore();}
    // The water foams where something comes out of it, or it looks cut off with a knife.
    const under=ripple && clip && !thing.draw ? ease((py+propFoot(p,s*flip,a*flip)-clip-1)/5) : 0;
    if(under>0) for(const [left,right] of widthAt(p,s*flip,a*flip,clip-py)) foamAlong(ctx,px+left,px+right,clip,beat,o*under);
  }

  // Flying birds are beyond the palm, and so is anything marked behind:'palm'. Grounded birds and other
  // loose things keep their own depth.
  const birdBehindPalm=thing=>thing.behind==='palm' || !thing.layer && thing.p==='bird' && !thing.rests && thing.x>30 && thing.x<400 && thing.y<352;
  scene.drawBirdsBehindPalm=ctx=>{
    let any=false;
    for(const thing of things) if(birdBehindPalm(thing)) {paint(ctx,thing);any=true;}
    return any;
  };
  // Big things he walks all the way round while a scene has them out (deep:true): whichever is nearer the water is in front.
  const inFront=thing=>thing.deep && !thing.behind && thing.y>scene.y+2;
  // Far out at sea: every ship, and what is marked far:true. It is painted with the sea, so the palm and the hut are in front.
  const farOut=thing=>thing.p==='ship' || thing.far;
  scene.drawFar=ctx=>{for(const thing of things) if(farOut(thing)) paint(ctx,thing);};
  scene.drawBack=ctx=>{
    for(const thing of things) if(thing.on) [thing.x,thing.y]=raftPoint(...thing.on);
    for(const thing of things) if(thing.layer==='back' && !farOut(thing) && !birdBehindPalm(thing) && !inFront(thing)) paint(ctx,thing);
    const {thing,side}=scene.rope ?? {};
    if(thing?.o>.9) {
      const {left,right,knot}=ropeRound(thing,side), lines=[[left,right]];
      // While nobody pulls, the end of it lies on the sand.
      if(!scene.hidden && !pullRope.other[scene.story().poseName] && !thing.behind) lines.push([knot,[knot[0]+side*17,thing.y+5],[knot[0]+side*2,thing.y+1]]);
      drawRope(ctx,lines);
    }
    drawCostumeBack(ctx,scene);
    if(costumeBacks[scene.costume] && !scene.hidden && !scene.lying) joinHim(ctx,'costume',scene.x,scene.y,pen=>drawCostumeBack(pen,scene));
  };
  // While he is behind the palm it is drawn over him, so what stands in front of it goes on again.
  scene.drawBeforePalm=ctx=>{
    for(const thing of things) if(thing.layer==='back' && thing.x<380 && thing.y>352 && !thing.clip && !thing.behind) paint(ctx,thing);
  };
  // What is down on his hair by now, and not still on its way there.
  const comesFrom=()=>[...gone,...dropped].findLast(old=>old.p===scene.hat.p && scene.t-old.t<.1);
  scene.wornNow=()=>scene.hat && !scene.hidden && !scene.lying && !(hatOn?.hat===scene.hat ? hatOn.from && scene.t-hatOn.t<(hatOn.raised ? raising+seating : handOver) : comesFrom()) ? scene.hat.p : null;
  scene.drawHeld=(ctx,story)=>{
    const {flip}=story;
    // Everything here is on him or in his hands, so it goes into his shadow and has none of its own.
    const his=(p,px,py,paint)=>{paint(ctx);joinHim(ctx,p,px,py,paint);};
    for(const thing of things) if(thing.layer==='behind-hands') paint(ctx,thing);
    const held=scene.rope && !scene.hidden && pullRope.other[story.poseName];
    if(held) {
      const {thing,side}=scene.rope, [fx,fy]=poseGrips[storyPoses[story.poseName].join('')].fist;
      const mirror=([dx,dy])=>[scene.x+story.dx+dx*flip,scene.y+story.dy+dy];
      const front=mirror([fx,fy]), other=mirror(held), {knot}=ropeRound(thing,side);
      // It goes into one side of a fist and comes out at the other.
      const short=(from,to,by)=>{const long=Math.hypot(to[0]-from[0],to[1]-from[1]) || 1;return [from[0]+(to[0]-from[0])*by/long,from[1]+(to[1]-from[1])*by/long];};
      const end=[other[0]-3*flip,other[1]+17];
      const lines=[[knot,short(front,knot,4.4)],[short(front,other,4.4),short(other,front,4.6)],[short(other,end,4.6),[other[0]-6*flip,other[1]+10],end]];
      drawRope(ctx,lines);
      joinHim(ctx,'rope',scene.x,scene.y,pen=>drawRope(pen,lines.slice(-2)));
    }
    if(scene.hat && !scene.hidden && !story.lying) {
      const {p,s=1,a=0}=scene.hat, [ox,oy,lean]=seatHat(p,story,{s,a});
      noteHat();
      const {raised}=hatOn, part=!hatOn.from ? 0 : raised ? 1-ease((scene.t-hatOn.t-raising)/seating) : handedOver(hatOn.t);
      let from=hatOn.from;
      if(raised && part>0) {
        // It is in that hand as soon as the hand is up.
        const up=story.holdAt(p,s,0);
        from={...from,x:up.x,y:up.y};
      }
      const px=mix(story.headAt.x+ox*flip,from?.x,part || 0) || story.headAt.x+ox*flip;
      // Over the front of his hair and not past his eyes.
      const py=(mix(story.headAt.y+oy,from?.y,part || 0) || story.headAt.y+oy)-(raised ? 7*Math.sin(Math.PI*Math.min(1,part)) : 0);
      onHead={p,x:px,y:py,s,a:a+lean,t:scene.t,worn:true,seat:[px-story.headAt.x,py-story.headAt.y]};
      const size=part>0 ? mix(s,Math.abs(hatOn.from.s),part) : s;
      his(p,px,py,pen=>drawProp(pen,wornArt(p,story),px,py,size*flip,(a+lean)*(raised ? 1-part : 1)*flip,1,scene.t*11));
      if(!part) story.drawHandsOverHat?.(ctx);
    }
    let tip=story.rodTip;
    // From the sand he has it before he straightens up.
    if(!scene.hidden && !story.lying) for(const item of scene.held) {
      const {p,s:full,a,o}=item, part=item.from ? handedOver(item.t+(item.from.waits ?? 0),item.from.worn ? lifting : item.from.y>rig.controller.y-24 ? .18 : handOver) : 0, s=part>0 ? mix(full,Math.abs(item.from.s),part) : full;
      if(p==='rod' && story.rodFrame!==undefined) continue;
      const first=scene.held.find(item=>!item.o) ?? scene.held[0];
      // He tips a long board or fishing rod upright as he squeezes it behind the trunk.
      const near=tippedThings.has(p) && palm.route===2 ? ease((38-Math.hypot(scene.x-palm.x,scene.y-palm.y))/30) : 0;
      const angle=a+(1.2-a)*near;
      const grip=o ? story.holdAt(first.p,first.s,first.a) : story.holdAt(p,s,angle);
      // What rides on a thing goes along when that is tipped.
      const tipped=o ? grip.angle-first.a : 0, c=Math.cos(tipped), k=Math.sin(tipped);
      let px=grip.x+(o ? o[0]*c-o[1]*k : 0)*flip, py=grip.y+(o ? o[0]*k+o[1]*c : 0);
      let turn=o ? angle+tipped : grip.angle;
      const still=part===1 && item.from.worn;
      if(part>0 && item.from.worn && scene.t-item.t<1) {
        // Until his hand has it, it goes where his head goes, as it sat there.
        const [sx,sy]=item.from.seat;
        Object.assign(item.from,{x:story.headAt.x+sx,y:story.headAt.y+sy});
        turn=mix(turn,item.from.a,part);
      }
      if(part>0 && Math.hypot(item.from.x-px,item.from.y-py)<90) {px=mix(px,item.from.x,part);py=mix(py,item.from.y,part)-(item.from.worn ? 7*Math.sin(Math.PI*part) : 0);}
      item.at={x:px,y:py,s,angle:turn*flip,t:scene.t};
      his(p,px,py,pen=>p==='bucket' && scene.catch ? drawFishBucket(pen,px,py,s*flip,turn*flip,scene.catch) :
        drawProp(pen,still ? wornArt(p,story) : p,px,py,s*flip,turn*flip,1,scene.t*11,item.eaten,p==='grilled-fish'));
      if(p.startsWith('tablet')) scene.screenAt={x:px,y:py};
      if(p==='rod') tip=rodEndAt(px,py,s,turn,flip);
      if(!o && grip.cover) story.drawFingers(ctx,grip.cover);
    }
    story.heldRodTip=tip;
  };
  scene.drawLine=tip=>{
    if(!scene.float || !tip) return;
    const end=scene.float, sag=scene.taut ? 1 : 13;
    brush.beginPath();
    brush.moveTo(tip.x,tip.y);
    brush.quadraticCurveTo((tip.x+end.x)/2,(tip.y+end.y)/2+sag,end.x,end.y-2);
    brush.strokeStyle='#e0e6ccb8';
    brush.lineWidth=.9;
    brush.stroke();
  };
  const shinesBehind=({of})=>of && !inFront(of) && !scene.hidden && scene.x>=320;
  scene.draw=(ctx,story,glowing,heldAlready=false)=>{
    if(glowing) {
      // Added light, so a lamp in full sun brightens the sand and never muddies it.
      ctx.save();
      ctx.globalCompositeOperation='screen';
      for(const thing of things) if(thing.layer==='glow' && !shinesBehind(thing)) paint(ctx,thing);
      ctx.restore();
      // The light of something he stands in front of does not shine through him.
      for(const thing of things) if(thing.layer==='glow' && shinesBehind(thing))
        behindHim(ctx,pen=>{const before=brush;brush=pen;paint(pen,thing);brush=before;},'screen');
      return;
    }
    if(!heldAlready) scene.drawHeld(ctx,story);
    if(!story.lineBehind) scene.drawLine(story.heldRodTip);
    for(const thing of things) if((!thing.layer && !birdBehindPalm(thing)) || (thing.layer==='back' && inFront(thing))) paint(ctx,thing);
    paintLeaving(ctx);
    // Foam where he comes out of the water.
    const {deep=0,turn=0}=scene.swim ?? {};
    if(deep>3 && !scene.hidden) {
      const reach=mix(12,36,Math.sin(turn)), {x:mx,y:my}=rig.controller;
      ctx.save();ctx.globalAlpha*=.7;waterfallRipples(mx,my+1,scene.t);ctx.restore();
      foamAlong(ctx,mx-reach,mx+reach,my,scene.t,.8*ease((deep-3)/9));
    }
  };
  return scene;
}

// Fish standing in the bucket, heads down. The bucket is drawn over them.
function drawCatch(ctx,px,py,s,count) {
  const visible=Math.max(0,Math.min(9,Math.floor(count)));
  for(let i=0;i<visible;i++) {
    const row=Math.floor(i/4), columns=Math.min(4,visible-row*4);
    const across=(i%4-(columns-1)/2)*3.4+(row%2 ? .6 : 0);
    drawProp(ctx,'fish',px+across*s,py-(4.5+row*.65)*s,.5*s,1.45+Math.sin(i*5.1)*.28,1,0);
  }
}

// Keep the contents in the bucket's own coordinates when he turns or tips it.
function drawFishBucket(ctx,px,py,scale,angle,count) {
  ctx.save();
  ctx.translate(px,py);ctx.rotate(angle);ctx.scale(scale,Math.abs(scale));
  drawCatch(ctx,0,0,1,count);
  drawProp(ctx,'bucket',0,0,1,0,1,0);
  ctx.restore();
}

// Scripts shared by several scenes -------------------------------------------

function* crabWalk(s,crab,px,seconds,py=crab.y) {
  // Not into his fire. It stops beside it.
  if(typeof clearOfLight==='function') px=clearOfLight(s.world,px,py);
  s.play('crab-walk');
  crab.moving=true;
  yield s.to(crab,{x:px,y:py},seconds,{smooth:false});
  crab.moving=false;
}

const addCrab=(s,px,py=392,size=.85)=>s.add('crab',px,py,{s:size,shadow:true});

// Something small to do while he sits still.
function* fidget(s,seat='sit',busy=()=>false) {
  const ideas=[
    function*() {s.strike('point');yield 1.6;s.strike(seat);},
    function*() {s.play('whistle');for(let i=0;i<3;i++) {note(s);yield .7;}},
    function*() {s.play('hum');note(s);yield 1.4;note(s);yield 1;},
    function*() {s.play('sigh');yield 1.5;},
    function*() {s.play('yawn');s.strike('crouch');yield 1.2;s.strike(seat);},
    function*() {for(let i=0;i<5;i++) {s.dy=-1.6;yield .16;s.dy=0;yield .22;}},
  ];
  while(true) {
    yield s.between(9,21);
    if(!busy()) yield* s.choose(ideas)();
  }
}

// He keeps time to whatever he is humming.
function note(s) {
  s.run(function*() {s.dy=-1.7;yield .13;s.dy=0;}());
}

function* puff(s,px,py,size=1) {
  const dust=s.add('dust',px,py,{s:size*.6});
  yield s.to(dust,{s:size*1.6,o:0},.8);
  s.remove(dust);
}

// What is left of a fire when the rain has had it.
function* steam(s,{x:px,y:py}) {
  for(let i=0;i<9;i++) {
    s.run(function*() {
      const cloud=s.add('puff',px-4+(i*5)%9,py-14,{s:.3,o:.75});
      yield s.to(cloud,{x:px+10+i%3*7,y:py-74-i%2*12,s:1.15,o:0},2.6,{smooth:false});
      s.remove(cloud);
    }());
    yield i<4 ? .3 : .8;
  }
}

function* splashAt(s,px,py,size=1) {
  const burst=s.add('splash',px,py,{s:size*.5});
  yield s.to(burst,{s:size*1.5,o:0},.75);
  s.remove(burst);
}

// He comes to admire the treasure and finds the hollow it stood in.
function* missTheTreasure(s) {
  if(s.world.treasure!=='gone') return;
  const [tx]=keepsakes.treasure;
  yield* s.go(tx-30,372);
  yield* s.act(['scan',1.4],['crouch',1.1,'huh'],['wide',1.5,'gasp'],['scan',1.3]);
  s.face=-1;
  yield* s.act(['scan',1.3],['ready',.7]);
  s.face=1;
  // One coin was dropped on the way out.
  const coin=s.add('coin',tx+14,379,{s:1,shadow:true});
  s.play('coin');
  yield 1;
  s.strike('crouch');
  yield .8;
  s.remove(coin);
  s.hold(['coin',1]);
  yield* s.act(['offer',1.8,'huh'],['scan',1.4],['ready',1,'sigh'],['wave',1.1,'whistle']);
  s.hold();
  s.world.treasure=null;
}

// Fishing ---------------------------------------------------------------------

const bucketSpot=[658,393], floatSpot=[812,421];

function* castOut(s,spot=floatSpot) {
  s.hold(['rod',1.06,.2]);
  s.lineOut=false;
  s.float=null;
  yield* s.act(['ready',.5],['windup',s.between(.7,1.2)],['release',.12,'cast-line']);
  const float=s.add('bobber',s.x+63,s.y-87,{s:1});
  s.float=float;
  s.lineOut=true;
  s.taut=false;
  yield s.to(float,{x:spot[0],y:spot[1]},.85,{arc:38,smooth:false});
  s.play('bobber');
  float.ripple=true;
  float.bob=1.3;
  float.clip=undefined;
  yield .5;
  return float;
}

// Sits with the rod until something happens.
function* settle(s,seconds) {
  yield* s.act(['ready',.6],['crouch',.5]);
  s.hold(['rod',1.06,.12]);
  s.strike('sit');
  const idle=s.run(fidget(s));
  yield seconds;
  s.stop(idle);
  s.dy=0;
  s.strike('sit');
}

function* bite(s,float) {
  for(let i=0;i<3;i++) {
    s.play('bobber');
    s.to(float,{y:floatSpot[1]+6},.14);
    yield .2;
    s.to(float,{y:floatSpot[1]},.25);
    yield i ? .5 : 1.1;
    if(!i) s.strike('point');
  }
  s.play('gasp');
  yield* s.act(['ready',.35],['windup',.5,'strain']);
  s.taut=true;
}

function* reel(s,float,rounds) {
  let px=float.x;
  for(let i=0;i<rounds;i++) {
    s.strike('reach');
    s.play('reel-line');
    s.run(function*() {for(let k=0;k<5;k++) {s.dx+=1.6;yield .06;}}());
    px-=(float.x-(s.x+95))/(rounds-i)*.6;
    s.to(float,{x:px+s.between(-9,9),y:floatSpot[1]+s.between(1,5)},.7);
    yield s.between(.6,1);
    s.strike('windup');
    s.play(i%2 ? 'strain' : 'line-twang');
    s.run(function*() {for(let k=0;k<5;k++) {s.dx-=1.6;yield .06;}}());
    yield s.between(.6,1);
  }
}

// He fishes where the sand ends, so the rod does not lie down there. He sets its butt in the wet sand beside him.
function layRod(s,dx) {s.rod=s.add('rod',s.x+dx+plantedRod.dx,s.y+plantedRod.dy,{s:1.06,a:plantedRod.angle,shadow:true});}

function* landCatch(s,float,p,size=1,tilt=.4) {
  s.play('splash-big');
  s.run(splashAt(s,float.x,float.y+4,1.1));
  s.remove(float);
  const thing=s.add(p,float.x,float.y,{s:size,a:0});
  s.float=thing;
  s.strike('release');
  yield s.to(thing,{x:s.x+30+(size-1)*14,y:s.y-58,a:tilt},.9,{arc:46,smooth:false});
  s.float=null;
  s.taut=s.lineOut=false;
  s.remove(thing);
  // The rod goes down on the sand while he looks at what he has.
  layRod(s,30);
  s.play('rod-sand');
  s.hold([p,size,0]);
  s.strike('offer');
}

function* toBucket(s,p='fish',size=1) {
  s.face=-1;
  yield* s.act(['ready',.5],['offer',.45]);
  // He has it until his hand is over the rim of the bucket, and tips it in from there.
  s.strike('bend');
  yield .37;
  const {x,y,angle}=s.held[0]?.at ?? {x:s.x-26,y:s.y-30,angle:0};
  s.hold();
  const fish=s.add(p,x,y,{s:-size,a:angle,thrown:true,clip:bucketSpot[1]-18});
  yield s.to(fish,{x:bucketSpot[0],y:bucketSpot[1]-18,a:-1.45},.24,{arc:6});
  s.remove(fish);
  s.bucket.count++;
  s.play('bucket');
  s.run(function*() {s.play('fish-wriggle');for(let i=0;i<6;i++) {s.bucket.a=Math.sin(i*2)*.1;yield .1;}s.bucket.a=0;}());
  yield .54;
  s.strike('ready');
  yield .5;
  s.face=1;
}

function* pickUpRod(s) {
  if(!s.rod) return;
  yield* s.act(['crouch',.6]);
  s.remove(s.rod);
  s.rod=null;
  s.hold(['rod',1.06,.2]);
  yield* s.act(['ready',.5]);
}

function addBucket(s,count=0) {
  return s.add('bucket',...bucketSpot,{s:1.15,count,shadow:true,draw(ctx,{x:px,y:py,s:size,a,count:n}) {
    // Rotate around the sand contact, as the original rocking bucket does.
    ctx.save();ctx.translate(px,py);ctx.rotate(a);
    drawFishBucket(ctx,0,-10*size,size,0,n);
    ctx.restore();
  }});
}

const catches={
  *fish(s) {
    const float=yield* castOut(s);
    yield* settle(s,s.wait());
    yield* bite(s,float);
    yield* reel(s,float,2+Math.floor(s.random()*2));
    const size=s.between(.75,1.1);
    yield* landCatch(s,float,'fish',size);
    s.play('fish-wriggle');
    yield* s.act(['offer',1.3],[s.choose(['high','wave','offer']),1.3,s.choose(['laugh','hum','whistle'])]);
    yield* toBucket(s,'fish',size);
    yield* pickUpRod(s);
  },
  // The one he will be telling the crabs about.
  *big(s) {
    const float=yield* castOut(s);
    yield* settle(s,s.wait());
    yield* bite(s,float);
    yield* reel(s,float,3);
    // It pulls back, and he plows a furrow down to the water.
    s.play('gasp');
    s.strike('reach');
    s.to(float,{x:floatSpot[0]+55,y:floatSpot[1]+8},1.6);
    for(let i=0;i<16;i++) {s.dx+=2.1;if(i%5===0) s.run(puff(s,s.x+s.dx-14,s.y-1,.6));yield .1;}
    s.play('strain');
    s.strike('windup');
    yield 1;
    yield* reel(s,float,5);
    for(let i=0;i<12;i++) {s.dx-=s.dx/(12-i);yield .05;}
    yield* landCatch(s,float,'fish',2,.2);
    s.run(puff(s,s.x-12,s.y,1));
    s.play('bonk');
    yield* s.act(['offer',1.4,'gasp'],['high',1.6,'applause'],['offer',1.2,'laugh']);
    s.run(function*() {for(let i=0;i<4;i++) {note(s);yield .5;}}());
    yield* s.act(['high',1.3,'laugh'],['offer',.8]);
    yield* toBucket(s,'fish',1.6);
    s.bucket.count++;
    yield* pickUpRod(s);
  },
  *boot(s) {
    const float=yield* castOut(s);
    yield* settle(s,s.wait()*.7);
    yield* bite(s,float);
    yield* reel(s,float,3);
    yield* landCatch(s,float,'boot',1.1,1);
    s.play('boot-water');
    yield* s.act(['offer',1.5,'huh'],['scan',1],['offer',1.1,'boot-drip'],['ready',.8,'grumble'],['windup',.8],['release',.2,'whoosh']);
    s.hold();
    const boot=s.add('boot',s.x+42,s.y-60,{s:1.1});
    yield s.to(boot,{x:s.x+150,y:424,a:9},1,{arc:40,smooth:false});
    s.remove(boot);
    s.play('splash-big');
    yield* splashAt(s,s.x+150,424,1);
    yield* s.act(['scan',1.2,'sigh']);
    yield* pickUpRod(s);
  },
  // Not a boot this time.
  *tablet(s) {
    const float=yield* castOut(s);
    yield* settle(s,s.wait()*.7);
    yield* bite(s,float);
    yield* reel(s,float,3);
    yield* landCatch(s,float,'tablet',1,.5);
    s.world.tablet=1;
    s.play('boot-drip');
    yield* s.act(['offer',1.6,'huh'],['scan',1]);
    s.hold(['tablet',1,.5]);
    yield* s.act(['listen',1.2],['offer',.5]);
    s.hold(['tablet',1]);
    for(let i=0;i<4;i++) {s.hold(['tablet',1,i%2 ? -.35 : .35]);s.play('boot-drip');yield .25;}
    s.hold(['tablet',1]);
    yield* s.act(['sit',1.2],['sit',.6,'tablet-tap'],['sit',.7,'tablet-tap'],['sit',1.1,'tablet-tap']);
    yield* s.act(['offer',1.2,'huh'],['high',1.4],['ready',1,'hum']);
    // It might dry out. He leans it on the bucket.
    s.face=-1;
    yield* s.act(['offer',.6],['crouch',.7]);
    s.hold();
    s.dryingTablet=s.add('tablet',bucketSpot[0]-20,381,{s:.95,a:-.2,shadow:true});
    s.play('boot');
    yield* s.act(['ready',.7]);
    s.face=1;
    yield* pickUpRod(s);
  },
  *treasure(s) {
    const float=yield* castOut(s);
    yield* settle(s,s.wait());
    yield* bite(s,float);
    yield* reel(s,float,3);
    // Far too heavy to lift, so he walks it in backwards.
    s.play('rope-creak');
    const sack=s.add('treasure',float.x-14,float.y+26,{s:.92,clip:428,ripple:true});
    s.remove(float);
    s.float={get x() {return sack.x;},get y() {return sack.y-30;}};
    for(let i=0;i<5;i++) {
      s.strike(i%2 ? 'reach' : 'windup');
      s.play(i%2 ? 'strain' : 'rope-creak');
      s.to(sack,{x:sack.x-11,y:sack.y-6},.8);
      yield 1;
    }
    sack.clip=undefined;
    sack.ripple=false;
    s.play('splash-big');
    s.strike('release');
    yield s.to(sack,{x:s.x+52,y:396},.9,{arc:16});
    sack.shadow=true;
    s.float=null;
    s.taut=s.lineOut=false;
    s.run(puff(s,sack.x,396,1.2));
    s.play('coin');
    layRod(s,30);
    s.hold();
    yield* s.act(['ready',.8,'huh'],['crouch',1.4],['crouch',.4,'coin']);
    s.hold(['coin',1.1]);
    yield* s.act(['offer',1.6,'gasp'],['high',1.6,'laugh']);
    s.run(function*() {
      for(let i=0;i<7;i++) {
        const coin=s.add('coin',sack.x+s.between(-6,6),sack.y-26,{s:.9});
        s.play('coin');
        s.run(function*() {yield s.to(coin,{x:coin.x+s.between(-34,24),y:394,a:8},.9,{arc:34,smooth:false});yield 5;s.to(coin,{o:0},.5);yield .5;s.remove(coin);}());
        yield .28;
      }
    }());
    for(let i=0;i<3;i++) {
      s.face=i%2 ? 1 : -1;
      yield* s.act(['high',.55,i ? '' : 'laugh'],['wide',.5],['high',.5]);
    }
    s.face=1;
    yield* s.act(['wide',1.1,'laugh'],['scan',1.2],['ready',.5]);
    // Nobody saw. Up the beach it goes.
    s.hold();
    const [tx,ty]=keepsakes.treasure;
    const gap=roomBeside(sack,1);
    yield* goRound(s,sack,Math.min(785,sack.x+gap),ground,-1);
    s.strike(pushPose(sack));
    s.play('strain');
    yield .7;
    // It is heavy, and slides ahead of him before his feet follow.
    const close=s.x-sack.x, off=s.t, drag=s.run(function*() {
      while(true) {sack.x=s.x-mix(close,gap,ease((s.t-off)/1.2));sack.y=mix(396,ty,ease((s.mark-s.x)/(s.mark-tx-60)));yield;}
    }());
    s.play('wood-drag');
    yield* s.go(tx+62,372,-1,.62);
    s.stop(drag);
    yield* s.act([pushPose(sack),.8,'strain']);
    yield s.to(sack,{x:tx,y:ty,s:keepsakeSize.treasure},.8);
    s.remove(sack);
    s.world.treasure=s.world.round ?? 0;
    s.run(puff(s,tx,ty,1));
    yield* s.act(['ready',.8,'coin'],['scan',1.2],['high',1.1,'laugh']);
    yield* s.go(s.mark);
    yield* pickUpRod(s);
  },
  // A bad cast, and the raft has it.
  *tangle(s) {
    s.hold(['rod',1.06,.2]);
    yield* s.act(['ready',.4],['windup',1],['release',.12,'cast-line']);
    const hook=s.add('bobber',s.x+63,s.y-87,{s:1});
    s.float=hook;
    s.lineOut=true;
    yield s.to(hook,{x:838,y:300},.8,{arc:44,smooth:false});
    s.play('cloth-catch');
    s.taut=true;
    hook.on=[838,300];
    yield* s.act(['ready',.9,'huh'],['windup',.9,'line-twang'],['reach',.5],['windup',1,'rope-creak'],['ready',.8,'grumble']);
    yield* s.go(752);
    for(let i=0;i<3;i++) {
      s.strike('windup');
      s.play('rope-creak');
      s.to(s.raft,{x:-1.6},.2);
      yield .8;
      s.strike('reach');
      s.to(s.raft,{x:0},.4);
      yield .5;
    }
    hook.on=null;
    if(s.chance(.6)) {
      // It comes free all at once, with supper on the end of it.
      s.play('line-twang');
      s.strike('windup');
      hook.p='fish';
      yield s.to(hook,{x:s.x-34,y:388,a:7},.8,{arc:70,smooth:false});
      s.float=null;
      s.lineOut=s.taut=false;
      for(let i=0;i<6;i++) {s.dx-=4;yield .04;}
      s.play('bonk');
      s.hold(['rod',1.06,.2]);
      yield* s.act(['sleep',1.5,'ouch'],['sit',1.2,'huh']);
      s.dx=0;
      s.face=-1;
      yield* s.act(['ready',.4],['crouch',.7]);
      s.remove(hook);
      s.hold(['fish',.95]);
      yield* s.act(['offer',1.3,'laugh'],['high',1.2]);
      s.rod=null;
      yield* s.go(s.mark);
      yield* toBucket(s,'fish',.95);
    } else {
      // The raft wins this one, and he needs a new length of line.
      s.play('line-twang');
      s.float=null;
      s.lineOut=s.taut=false;
      for(let i=0;i<6;i++) {s.dx-=4;yield .04;}
      s.play('bonk');
      yield* s.act(['sit',1.8,'ouch'],['point',1.2,'grumble'],['ready',.7]);
      s.dx=0;
      yield* s.go(s.mark);
      s.run(function*() {yield 20;yield s.to(hook,{y:395},1.2,{smooth:false});s.play('bobber');s.remove(hook);}());
    }
    s.hold(['rod',1.06,.2]);
  },
  // He nods off, and so does his supper's bad luck.
  *doze(s) {
    const float=yield* castOut(s);
    yield* settle(s,s.wait()*.6);
    s.play('yawn');
    s.strike('crouch');
    yield 1.4;
    const nap=s.between(16,26)*Math.max(.5,s.pace), dry=s.rainWithin(nap)<=wet;
    // In the rain he only stares at the sea, and misses the bite just the same.
    s.strike(dry ? 'sleep' : 'gaze');
    const z=dry ? s.run(snore(s)) : null;
    yield nap;
    s.play('bobber');
    s.to(float,{y:floatSpot[1]+9},.2);
    yield 1;
    s.to(float,{x:float.x+26,y:floatSpot[1]},.6);
    yield 1.2;
    if(z) {s.stop(z);hasSlept(s);}
    s.play('gasp');
    s.strike('ready');
    yield .5;
    yield* s.act(['windup',.6,'line-twang'],['scan',1.2],['ready',.8,'sigh']);
    s.remove(float);
    s.float=null;
    s.lineOut=false;
  },
  *gulls(s) {yield* gullRaid(s);},
};

// How full his lungs are, from 0 to 1. In, a moment's rest, out, and a longer rest.
function lungs(age) {
  return ease(age/1.5)*(1-ease((age-1.8)/1.9));
}

// Asleep for as long as this runs. Each breath lifts his chest and lets go of one small z,
// which shore.js draws, so it reads as sleep with the sound off too.
function* snore(s) {
  const breath={};
  s.sleeper=breath;
  try {
    while(true) {
      s.breathAt=s.t;
      s.play('snore');
      yield s.between(4.2,5.2);
    }
  } finally {
    // He can turn over, which starts a new one of these before the old one is gone.
    if(s.sleeper===breath) s.breathAt=null;
  }
}

// With more rain than this he does not sleep out in the open (underRoof in quiet-time.js).
const wet=.15;
// Nods off where he is for a while.
function* asleepFor(s,seconds) {
  const z=s.run(snore(s)), dream=seconds>=24 ? dreamFrom(s,napDreams,dreamsIn.nap) : null;
  if(dream) {
    const [name,long]=dream, last=Math.min(long,seconds-10), before=s.between(5,seconds-last-4);
    yield before;
    yield* dreamOf(s,name,last);
    yield seconds-before-last;
  } else yield seconds;
  s.stop(z);
  hasSlept(s);
}
// He is not sleepy again for hours, or for about one after dark, also across restarts.
const sleepy=s=>s.now()>=(s.world.nextNap ?? 0);
function hasSlept(s) {
  const hour=36e5*Math.max(.2,s.pace);
  s.world.nextNap=s.now()+Math.round(hour*(s.darkness>.55 ? s.between(1,1.8) : s.between(3.5,6)));
}
// Most of his sleep has no dream in it. When there is one, it is none of the last three.
const dreamsIn={nap:.25,long:.4};
function dreamFrom(s,dreams,share) {
  if(!s.chance(share)) return null;
  const lately=s.world.dreamt ?? [], fresh=dreams.filter(([name])=>!lately.includes(name));
  const dream=s.choose(fresh.length ? fresh : dreams.filter(([name])=>name!==lately.at(-1)));
  s.world.dreamt=[...lately.filter(name=>name!==dream[0]),dream[0]].slice(-3);
  return dream;
}

// Gulls want the fish. He has a fishing rod. It goes either way, but he wins more than he loses.
function* gullRaid(s) {
  const n=s.bucket.count;
  if(n<1) {yield* catches.fish(s);return;}
  const float=yield* castOut(s);
  yield* settle(s,s.wait()*.5);
  const [bx,by]=bucketSpot;
  const gulls=[0,1].map(i=>s.add('bird',i ? -40 : 1000,70+i*26,{s:.85,flap:9-i,flip:i ? -1 : 1}));
  s.play('bird');
  gulls.forEach((g,i)=>s.to(g,{x:bx-40+i*96,y:235+i*14},3.2,{arc:-20}));
  yield 2.4;
  s.strike('point');
  s.play('bird');
  yield 1;
  // First pass over the bucket.
  const thief=gulls[0];
  thief.flip=1;
  s.to(thief,{x:bx+6,y:by-46},.9);
  s.play('gull-alarm');
  yield .6;
  s.play('gasp');
  s.remove(float);
  s.float=null;
  s.lineOut=false;
  s.hold(['rod',1.06,.2]);
  s.strike('ready');
  yield .3;
  s.face=-1;
  const swat=function*(times,hit) {
    for(let i=0;i<times;i++) {
      s.strike('windup');
      yield .32;
      s.strike('release');
      s.play('whoosh');
      yield .12;
      if(hit && i===times-1) return;
      s.to(thief,{x:s.x-70+s.between(-34,8),y:by-s.between(88,128)},.35);
      if(i%2) s.play('gull-alarm');
      yield .3;
    }
  };
  yield* swat(3,false);
  const ending=s.raids++%2===0 ? s.choose(['beaten','dropped']) : s.choose(['stolen','beaten','spilled','hooked']);
  if(ending==='beaten') {
    s.to(thief,{x:s.x-62,y:s.y-88},.3);
    yield* swat(2,true);
    s.play('bonk');
    s.run(puff(s,s.x-62,s.y-88,1.2));
    thief.flap=22;
    yield s.to(thief,{x:s.x-126,y:s.y-6,a:5},.7,{arc:22,smooth:false});
    thief.p='gull-rest';thief.a=0;thief.flap=0;thief.shadow=true;thief.y=s.y;
    s.play('gull-land');
    s.to(gulls[1],{x:-60,y:90},3);
    yield* s.act(['ready',.7],['wave',.8,'hey']);
    thief.p='bird';thief.flap=13;thief.shadow=false;
    s.play('gull-alarm');
    s.to(thief,{x:-60,y:120},2.2);
    yield* s.act(['high',1.4,'laugh'],['wave',.7],['high',.8,'applause'],['ready',.6]);
  } else if(ending==='dropped') {
    // It gets the fish, then the rod gets it.
    s.to(thief,{x:bx+4,y:by-34},.35);
    yield .4;
    s.bucket.count--;
    const fish=s.add('fish',bx+4,by-24,{s:.8});
    s.play('fish-wriggle');
    s.to(thief,{x:s.x-64,y:s.y-92},.7);
    s.to(fish,{x:s.x-62,y:s.y-80},.7);
    yield .45;
    yield* swat(1,true);
    s.play('bonk');
    s.run(puff(s,thief.x,thief.y,1));
    s.to(thief,{x:-60,y:70},2);
    s.to(gulls[1],{x:-70,y:120},2.6);
    s.hold();
    layRod(s,30);
    s.strike('offer');
    yield s.to(fish,{x:s.x-22,y:s.y-56,a:7},.6,{arc:24,smooth:false});
    s.remove(fish);
    s.hold(['fish',.8]);
    yield* s.act(['offer',.9,'gasp'],['high',1.4,'laugh'],['offer',.5]);
    yield* toBucket(s,'fish',.8);
    yield* pickUpRod(s);
  } else if(ending==='stolen') {
    s.to(thief,{x:bx+4,y:by-34},.35);
    yield .4;
    s.bucket.count--;
    const fish=s.add('fish',bx+4,by-24,{s:.8});
    s.play('fish-wriggle');
    s.to(thief,{x:-80,y:60},3);
    s.to(fish,{x:-78,y:72},3);
    yield* swat(1,true);
    s.to(gulls[1],{x:-60,y:110},2.4);
    yield* s.act(['ready',.5,'bird'],['wave',.9,'hey'],['wave',.8,'grumble'],['ready',.8,'sigh']);
    s.remove(fish);
  } else if(ending==='spilled') {
    // His own backswing does more damage than the gulls.
    yield* swat(1,true);
    s.play('bucket-sand');
    s.to(s.bucket,{a:-1.35},.25);
    // It takes what leans on it along.
    const leaning=s.dryingTablet, stood=leaning && {x:leaning.x,a:leaning.a};
    if(leaning) s.to(leaning,{x:bx-52,a:-1.2},.3);
    const lost=Math.min(2,s.bucket.count);
    s.bucket.count-=lost;
    for(let i=0;i<lost;i++) {
      const fish=s.add('fish',bx-14,by-6,{s:.8});
      s.run(function*() {
        for(let hop=0;hop<3;hop++) {
          s.play('fish-wriggle');
          yield s.to(fish,{x:fish.x-22-i*9,y:by+4+hop*10,a:fish.a+1.4},.5,{arc:15,smooth:false});
        }
        s.play('splash-big');
        s.run(splashAt(s,fish.x,fish.y,.7));
        s.remove(fish);
      }());
    }
    gulls.forEach((g,i)=>s.to(g,{x:i ? 1020 : -60,y:80},3));
    s.play('laugh');
    s.hold();
    layRod(s,30);
    yield* s.act(['wide',1.1,'gasp'],['crouch',.8]);
    s.to(s.bucket,{a:0},.35);
    if(leaning) s.to(leaning,stood,.5);
    s.play('bucket');
    yield* s.act(['crouch',.7],['ready',.8,'sigh']);
    s.face=1;
    yield* pickUpRod(s);
  } else {
    // The hook finds a feather, and the two of them have a tug of war.
    s.strike('windup');
    yield .4;
    s.strike('release');
    s.play('line-twang');
    s.float=thief;
    s.lineOut=s.taut=true;
    s.play('gull-alarm');
    for(let i=0;i<4;i++) {
      s.to(thief,{x:s.x-110-i%2*36,y:s.y-128-i*6},.5);
      s.strike(i%2 ? 'reach' : 'windup');
      s.play(i%2 ? 'strain' : 'line-twang');
      for(let k=0;k<5;k++) {s.dx+=i%2 ? 2.4 : -2.4;yield .1;}
    }
    s.float=null;
    s.lineOut=s.taut=false;
    s.dx=0;
    gulls.forEach((g,i)=>s.to(g,{x:i ? 1020 : -60,y:60},2.4));
    s.play('bonk');
    yield* s.act(['sit',1.1,'ouch'],['scan',.1]);
    // The bird left something behind on its way up.
    s.hold(['rod',1.06,.2]);
    yield* s.act(['ready',.6],['wave',1,'laugh'],['high',1]);
  }
  gulls.forEach(g=>s.remove(g));
  s.face=1;
  s.dx=0;
  if(!s.rod) s.hold(['rod',1.06,.2]);
}

pastimes.set('The long cast',{
  length:{relaxed:20,lively:12,wild:7},
  *play(s) {
    const started=s.t;
    yield* missTheTreasure(s);
    yield* s.stash(['bucket',1.1],['rod',1.06,.1,[2,-3]]);
    yield* s.go(s.mark);
    s.face=-1;
    yield* s.act(['ready',.5],['crouch',.7]);
    s.bucket=addBucket(s);
    s.bucket.x=bucketSpot[0];
    s.hold(['rod',1.06,.2]);
    s.play('bucket-sand');
    yield .5;
    s.strike('ready');
    s.face=1;
    yield* s.act(['ready',.4],['scan',1.4],['ready',.5,'hum']);

    const before=s.world.fish;
    s.run(function*() {while(true) {s.world.fish=Math.min(12,before+s.bucket.count);yield 1;}}());
    const count=Math.max(6,Math.round(13*s.pace));
    const plan=Array(count).fill('fish');
    const put=(share,name)=>{plan[Math.min(count-1,Math.round(count*share))]=name;};
    put(.24,'gulls');
    put(.4,s.choose(sleepy(s) ? ['tangle','doze','boot'] : ['tangle','boot']));
    put(.52,s.world.tablet===0 ? 'tablet' : s.choose(['boot','tangle']));
    put(.66,'gulls');
    put(.78,s.world.treasure===null && s.world.tablet!==0 && s.chance(.5) ? 'treasure' : 'big');
    s.raids=0;
    const total=minutesFor(s.title,s.pace)*60-40;
    // What is left of the time is spent waiting, shared between the catches still to come.
    let left=count;
    s.wait=()=>Math.max(6,(total-(s.t-started)-left*24)/left*s.between(.75,1.25));
    for(const name of plan) {
      yield* catches[name](s);
      left--;
    }

    // Time to see what the day was worth.
    yield* s.act(['crouch',.6]);
    s.hold();
    layRod(s,30);
    yield .3;
    s.face=-1;
    yield* s.act(['ready',.4],['crouch',.9]);
    const n=s.bucket.count;
    s.remove(s.bucket);
    if(s.dryingTablet) s.remove(s.dryingTablet);
    s.catch=n;
    s.hold(['bucket',1.15]);
    s.play('strain');
    yield* s.act(['ready',.4]);
    s.face=1;
    yield* s.act(['ready',.5],['high',1.8,n>2 ? 'laugh' : 'sigh'],['offer',1.2],['crouch',.6]);
    s.remove(s.rod);
    s.hold(['bucket',1.15],['rod',1.06,.1,[2,-3]]);
    s.play('whistle');
    yield* s.act(['ready',.4]);
    yield* s.stash();
    yield* s.go(330);
  },
});

// Reading ---------------------------------------------------------------------

pastimes.set('Chapter after chapter',{
  length:{relaxed:8.5,lively:5.5,wild:3.5},
  *play(s) {
    const began=s.t, total=minutesFor(s.title,s.pace)*60;
    yield* missTheTreasure(s);
    // The crab that listens sits beside his feet.
    s.mark=clearMark(s,60,95);
    s.hat=null;
    yield* s.stash(['book',.95]);
    s.hat={p:'straw-hat',s:1.02,a:.04};
    yield* s.go(s.mark);
    yield* s.act(['ready',.6],['crouch',.6],['sit',1.2,'book-open']);
    const crab=addCrab(s,-30,396);
    let audience=false;
    s.run(function*() {
      yield Math.max(12,total*.16);
      crab.x=s.mark+230;crab.y=420;
      yield* crabWalk(s,crab,s.mark+60,5,393);
      audience=true;
    }());
    const hop=()=>{if(audience) s.run(function*() {s.to(crab,{y:392},.3,{arc:13});yield .3;}());};
    const turn=function*() {
      s.play('page-turn');
      const leaf=s.add('paper',s.x+30,s.y-35,{s:.6,a:.4});
      yield s.to(leaf,{x:s.x+19,a:-.5,o:.2},.42,{arc:5});
      s.remove(leaf);
    };
    const passages=[
      function*() {yield* s.act(['sit',.2,'laugh']);for(let i=0;i<4;i++) {s.dy=-2;yield .12;s.dy=0;yield .16;}},
      function*() {yield* s.act(['sit',.6,'gasp']);hop();yield 1.4;},
      function*() {yield* s.act(['sit',1,'sigh'],['sit',1.4,'hum']);},
      // A sad part. He needs a moment.
      function*() {
        yield* s.act(['head-down',1.2,'sigh'],['head-down',1.4]);
        for(let i=0;i<2;i++) {
          const tear=s.add('drop',s.x+12,s.y-50,{s:.7});
          s.play('drip');
          yield s.to(tear,{y:s.y-16},.6);
          s.remove(tear);
          yield .7;
        }
        s.strike('sit');
      },
      // A duel. He has to act it out.
      function*() {
        yield* s.act(['ready',.5,'book-close'],['windup',.5,'hey'],['release',.45,'whoosh'],['windup',.4],['release',.4,'whoosh'],
          ['reach',.5],['high',1.2,'laugh'],['ready',.5],['crouch',.5],['sit',.6,'book-open']);
        hop();
      },
      // He reads the good bit out to whoever is listening.
      function*() {
        yield* s.act(['point',1.1,'mutter'],['sit',1.2,'mutter'],['point',.9,'mutter'],['sit',.6]);
        hop();
        yield .4;
      },
      function*() {yield* s.act(['sit',.6,'huh']);yield* turn();yield* s.act(['sit',1.6,'huh'],['sit',.5]);yield* turn();},
      function*() {
        s.play('yawn');
        if(s.rainWithin(26)>wet) {yield* s.act(['crouch',1.2],['sit',2,'sigh'],['gaze',3,'grumble'],['sit',.6]);return;}
        yield* s.act(['crouch',1.2],['sleep',.5]);
        const z=s.run(snore(s));
        yield s.between(14,24)*Math.max(.5,s.pace);
        s.stop(z);
        if(audience) {s.play('crab-pinch');hop();}
        yield .5;
        yield* s.act(['sit',1.2,'gasp']);
      },
    ];
    let last=-1;
    while(s.t-began<total-40) {
      yield s.between(13,30)*Math.max(.5,s.pace);
      yield* turn();
      if(s.chance(.5)) {
        let next;
        do next=Math.floor(s.random()*passages.length); while(next===last);
        last=next;
        yield s.between(2,5);
        yield* passages[next]();
      }
    }
    // The end.
    yield* turn();
    yield 4;
    yield* s.act(['sit',1.5,'book-close'],['sit',1.6,'sigh']);
    s.run(function*() {for(let i=0;i<3;i++) {s.play('crab-castanet');hop();yield .6;}}());
    s.play('applause');
    yield* s.act(['ready',.8],['wave',1.1],['offer',1.3,'laugh'],['high',1]);
    s.run(function*() {yield 1;yield* crabWalk(s,crab,s.mark+240,5,430);s.remove(crab);}());
    yield* s.stash();
    s.hat=null;
    yield* s.go(330);
    // The closer stash can get him home before his audience has walked away.
    if(s.palm.route===2) yield ()=>!s.things.includes(crab);
  },
});

// Sleeping --------------------------------------------------------------------

// His mat comes out of the roll and goes back into it. He crouches at one end of it, "side" says which, with "keeps" in
// his hand, and it runs out from there. "open" is how much of it lies flat.
const matReach=33, matWide=126;
function drawUnrolling(ctx,{x:px,y:py,s:size,open,side}) {
  const {image,left,top,width:across,height:down,displayWidth:w,displayHeight:h}=paintedObjects.get('palm-mat');
  const edge=w*(open-.5);
  ctx.save();
  ctx.translate(px,py);
  ctx.scale(size,size);
  ctx.save();
  ctx.transform(1,0,-.85,1.3,0,0);
  ctx.beginPath();
  if(side<0) ctx.rect(-w/2,-h,edge+w/2,h*2); else ctx.rect(-edge,-h,edge+w/2,h*2);
  ctx.clip();
  ctx.drawImage(image,left,top,across,down,-w/2,-h/2,w,h);
  ctx.restore();
  // What is still rolled up lies along the edge and gets thinner.
  // The roll he carries turns out of his hand onto the end of the mat and gets thinner on its way.
  if(open<1) {
    const roll=paintedObjects.get('mat-roll'), turned=ease(Math.min(1,open/.1)), full=.8/size;
    const long=mix(roll.displayWidth*full,h*Math.hypot(.85,1.3)+3,turned), thick=mix(roll.displayHeight*full,2.5+10.5*Math.sqrt(1-open),turned);
    ctx.translate(-side*edge,-thick*.4*turned);
    ctx.rotate((Math.atan2(.85,1.3)-Math.PI/2)*turned);
    ctx.drawImage(roll.image,roll.left,roll.top,roll.width,roll.height,-long/2,-thick/2,long,thick);
  }
  ctx.restore();
}
function matEnd(s,at,size) {
  const lamp=s.world.nightLight, side=lamp && !lamp.held && typeof nightFoot==='function' && nightFoot(lamp).x<at && nightFoot(lamp).x>at-220 ? 1 : -1;
  return {side,x:at+side*(matWide/2*size+matReach)};
}
function* unrollMat(s,at,level,size,feet,...keeps) {
  const end=matEnd(s,at,size);
  yield* s.go(end.x,feet,-end.side,.8);
  yield* s.act(['ready',.6],['crouch',.8]);
  s.hold(...keeps);
  const mat=s.add('palm-mat',at,level,{s:size,layer:'back',open:0,side:end.side,draw:drawUnrolling});
  s.play('paper');
  yield s.to(mat,{open:1},1.3);
  delete mat.draw;
  mat.shadow=true;
  yield .3;
  return mat;
}
function* rollUpMat(s,mat,feet,...keeps) {
  const end=matEnd(s,mat.x,mat.s);
  yield* s.go(end.x,feet,-end.side,.8);
  yield* s.act(['crouch',.8]);
  Object.assign(mat,{side:end.side,draw:drawUnrolling,shadow:false});
  s.play('paper');
  yield s.to(mat,{open:0},1.4);
  s.remove(mat);
  s.hold(['mat-roll',.8],...keeps);
  yield .4;
}

// Under his roof there is no room to stretch, so there he yawns sitting down.
function* bedtimeStretch(s,ready,high,crouch,sit) {
  if(s.y>hutAt[1]+4) yield* s.act(ready,high,crouch,sit);
  else yield* s.act([ready[0],.3,ready[2]],crouch,['yawn-seat',high[1]+ready[1]-.3,high[2]],sit);
}

function* lieDown(s) {
  yield* bedtimeStretch(s,['ready',.4],['high',1.5,'yawn'],['crouch',.6],['sit',.6]);
  s.hold();
  s.lying={pose:'belly'};
  yield 1;
}

// Dreams ----------------------------------------------------------------------

// What he dreams is a picture show in a cloud over his head (drawDream in thoughts.js), and it gets out: whatever happens in
// there happens to him or beside him as well, and he sleeps through all of it. The cloud only knows its name and its clock, so
// a scene that is picked up again dreams on where it was.
function* dreamOf(s,name,seconds) {
  s.dream={name,at:s.t,until:s.t+seconds,seconds};
  yield seconds;
  s.dream=null;
}
// Where the cloud is, from his feet: its middle and how far it reaches.
const dreamCloud={x:38,y:-111,wide:90,low:-34};
// The two that make sense with nothing around him, for naps.
const napDreams=[['feast',20],['whale',18],['flying',18],['king',18]];
// The side with more beach that his light is not on.
const awayFromLight=s=>{const lamp=s.world.nightLight, at=lamp && !lamp.held && typeof nightFoot==='function' ? nightFoot(lamp).x : NaN;
  return Number.isFinite(at) ? Math.sign(s.x-at) || 1 : s.x<500 ? 1 : -1;};

const sleepDreams=[
  // He flies. So does the rest of him, until a gull finds out what a dream is made of.
  ['flying',function*(s,{home}) {
    const show=s.run(dreamOf(s,'flying',26));
    yield 4;
    if(home) {yield 22;return;}
    s.play('magic');
    const began=s.t;
    const floats=s.run(function*() {while(true) {const t=s.t-began;s.dy=-46*ease(t/5)-3*Math.sin(t*1.6)*ease(t/5);yield;}}());
    yield 9;
    const gull=s.add('bird',-40,150,{s:.8,flap:8,flip:-1});
    yield s.to(gull,{x:s.x+dreamCloud.x-dreamCloud.wide-16,y:s.y+dreamCloud.y},5.2);
    s.play('gull-land');
    yield .5;
    // Pop.
    s.stop(show);
    s.dream={name:'flying',at:s.dream?.at ?? s.t,until:s.t+.22,seconds:26,popped:s.t};
    s.play('bonk');
    gull.flip=1;
    s.to(gull,{x:-60,y:80},3);
    yield .35;
    s.dream=null;
    s.stop(floats);
    s.play('falling');
    s.haste=4;
    s.dy=0;
    yield .42;
    s.haste=undefined;
    s.play('boom');
    for(const dx of [-44,-18,10,36]) s.run(puff(s,s.x+dx,s.y+1,1.5));
    yield 1.6;
    // Not even that.
    s.play('mutter');
    yield 1.6;
    s.remove(gull);
  }],
  // A cake as tall as he is. One of the guests takes it home.
  ['feast',function*(s,{up}) {
    const show=s.run(dreamOf(s,'feast',24));
    const crab=addCrab(s,1000,430,.9), at=s.x+dreamCloud.x+50, foot=393-up;
    yield* crabWalk(s,crab,at,9.5,foot);
    yield 1.5;
    s.play('crab-pinch');
    crab.shadow=foot+6;
    yield s.to(crab,{y:s.y+dreamCloud.y+22},.7);
    yield 2.6;
    const cake=s.add('cake',crab.x,crab.y-14,{s:1.35});
    s.to(cake,{y:foot-14},.6);
    yield s.to(crab,{y:foot},.6);
    crab.shadow=true;
    s.play('gasp');
    yield .8;
    const carried=s.run(function*() {while(true) {cake.x=crab.x;cake.y=crab.y-14-Math.abs(Math.sin(s.t*9))*1.2;yield;}}());
    yield* crabWalk(s,crab,1010,9,430);
    s.stop(carried);
    s.remove(crab);s.remove(cake);
    yield ()=>show.done;
    s.play('sigh');
    yield 1;
  }],
  // King of the crabs, carried through his kingdom. They mean it.
  ['king',function*(s,{home}) {
    const show=s.run(dreamOf(s,'king',34));
    if(home) {yield 35;return;}
    const way=awayFromLight(s), x0=s.x;
    const bearers=[-46,-22,4,28].map((dx,i)=>addCrab(s,way>0 ? 1000+i*26 : 1080+i*26,430,.72));
    const seats=[-46,-22,4,28];
    s.play('crab-walk');
    yield Math.max(...bearers.map((crab,i)=>s.to(crab,{x:x0+seats[i],y:391},8+i*.5,{smooth:false})));
    yield .8;
    s.play('strain');
    s.dy=-9;
    yield 1;
    s.play('crab-castanet');
    // To the side and home again, in step.
    const from=s.t, far=74, long=16;
    while(s.t<from+long) {
      const p=(s.t-from)/long, there=(1-Math.cos(p*Math.PI*2))/2;
      s.dx=way*far*there;
      s.dy=-9-1.6*Math.abs(Math.sin((s.t-from)*5));
      bearers.forEach((crab,i)=>{crab.x=x0+seats[i]+s.dx;crab.y=391-1.2*Math.abs(Math.sin((s.t-from)*5+i));});
      if(Math.floor((s.t-from)*60)%150===149) s.play('crab-castanet');
      yield;
    }
    s.dx=0;s.dy=0;
    bearers.forEach(crab=>{crab.y=391;});
    yield .7;
    s.play('crab-walk');
    yield Math.max(...bearers.map((crab,i)=>s.to(crab,{x:1010+i*24,y:430},9.7-i*.4,{smooth:false})));
    for(const crab of bearers) s.remove(crab);
    yield ()=>show.done;
  }],
  // In there a ship comes for him at last. Out here one does, waits, toots, and leaves.
  ['rescue',function*(s) {
    const show=s.run(dreamOf(s,'rescue',44)), waits=Math.min(860,s.x+dreamCloud.x+dreamCloud.wide+86);
    const ship=s.add('ship',1040,258,{s:.62,flip:-1,layer:'back',bob:.6});
    yield s.to(ship,{x:waits},20,{smooth:false});
    for(let i=0;i<4;i++) {s.play('ship');yield 3.2;}
    yield 2;
    ship.flip=1;
    s.to(ship,{x:1060},15);
    yield 9;
    s.play('ship');
    yield 6;
    s.remove(ship);
    yield ()=>show.done;
    s.play('laugh');
    yield 1.5;
  }],
  // He rides a whale through the sky. The one in the sea has heard about it.
  ['whale',function*(s,{home}) {
    const show=s.run(dreamOf(s,'whale',25)), at=s.x+dreamCloud.x+dreamCloud.wide+64;
    yield 7;
    s.play('whale-low');
    const whale=s.add('whale',at,372,{s:.95,flip:-1,layer:'back',clip:333,ripple:true});
    yield s.to(whale,{y:338},3);
    yield 1.4;
    s.play('whale-spout');
    // Up in a bow, and down on him.
    for(let i=0;i<16;i++) {
      s.run(function*() {
        const drop=s.add('drop',at-14,300,{s:.7+i%3*.2,o:.95});
        yield s.to(drop,{x:s.x-52+(i*37)%84,y:home ? s.y-60 : s.y-14},1.25,{arc:150,smooth:false});
        if(!home) s.run(splashAt(s,drop.x,drop.y,.45));
        s.remove(drop);
      }());
      yield .09;
    }
    yield 1.2;
    s.play('splash-big');
    yield .7;
    if(!home) s.play('cough');
    yield 1.6;
    s.play('whale-song');
    yield s.to(whale,{y:374},3.4);
    s.remove(whale);
    yield ()=>show.done;
  }],
];

function* ghostTakesTheTreasure(s) {
  const [tx,ty]=keepsakes.treasure;
  const ghost=s.add('ghost-pirate',720,330,{s:1,o:0,bob:2.5,flip:-1});
  s.play('ghost');
  s.to(ghost,{o:.78},2.5);
  yield 2.6;
  yield s.to(ghost,{x:tx+130,y:346},7);
  // It stops to make sure he is asleep.
  ghost.flip=1;
  yield 2.2;
  ghost.flip=-1;
  yield s.to(ghost,{x:tx+34,y:350},4);
  yield 1.4;
  s.play('coin');
  s.hiddenKeepsakes.add('treasure');
  s.world.treasure='gone';
  const sack=s.add('treasure',tx,ty,{s:keepsakeSize.treasure,shadow:ty});
  ghost.flip=1;
  s.to(sack,{x:tx+30,y:ty-22,o:.8},1.6);
  yield 1.8;
  s.play('ghost');
  s.to(sack,{x:760,y:ty-40},9);
  yield s.to(ghost,{x:730,y:340},9);
  s.to(sack,{o:0,x:772},2.4);
  yield s.to(ghost,{o:0,x:742},2.4);
  s.remove(sack);
  s.remove(ghost);
}

pastimes.set('Dead to the world',{
  length:{relaxed:7,lively:5,wild:3.5},
  *play(s) {
    const total=minutesFor(s.title,s.pace)*60;
    const began=s.t;
    // With rain on the way he takes his bed under his own roof. It has a floor, so the mat stays rolled up.
    const home=underRoof(s,total*.9), up=home ? ground-hutAt[1]-2 : 0;
    if(home) yield* thinksOfHome(s);
    s.mark=home ? hutBed : bedside(s,s.mark);
    if(!home) yield* s.stash(['mat-roll',.8]);
    const mat=home ? null : yield* unrollMat(s,s.mark-10,387,1,ground);
    if(home) yield* intoBed(s);
    else yield* s.go(s.mark);
    yield* lieDown(s);
    let z=s.run(snore(s));

    // All of this happens on tiptoe. None of it wakes him.
    const quiet=[];
    // Whether what just happened was only a sound or a turn, so the next thing is not far off.
    let still=false;
    // A crab comes to see whether he is awake, and is on tiptoe on the way back.
    const passerBy=function*() {
      const crab=addCrab(s,s.mark+230,424,.76);
      yield* crabWalk(s,crab,s.mark+76,7,393-up);
      yield 2.4;
      yield* crabWalk(s,crab,s.mark+240,9,428);
      s.remove(crab);
    };
    const night=s.darkness>.5;
    if(Number.isFinite(s.world.treasure) && (s.world.round ?? 0)-s.world.treasure>=10) quiet.push(ghostTakesTheTreasure);
    quiet.push(
      // A crab climbs up and finds he is warm.
      function*() {
        const crab=addCrab(s,s.mark+230,424,.8);
        yield* crabWalk(s,crab,s.mark+58,9,393-up);
        yield 3;
        crab.shadow=false;
        s.play('crab-walk');
        yield s.to(crab,{x:s.mark-18,y:367-up},1.8,{arc:6});
        crab.rests=1;
        // His belly goes up and down, and it finds out what that is good for.
        const sits=()=>367-up-(s.breathAt===null ? 0 : 3*lungs(s.t-s.breathAt));
        const ride=s.run(function*() {while(true) {crab.y=sits();yield;}}());
        yield 5;
        s.stop(ride);
        for(const high of [8,14,22,32,44,56,64]) {
          s.play('crab-castanet');
          const long=.5+high*.009, began=s.t;
          while(s.t<began+long) {
            const p=(s.t-began)/long;
            crab.y=sits()-high*Math.sin(Math.PI*p);
            crab.a=high>30 ? Math.PI*2*ease(p) : 0;
            yield;
          }
          crab.a=0;crab.y=sits();
          yield .12;
        }
        crab.rests=0;
        yield s.to(crab,{x:s.mark+62,y:393-up},1.4,{arc:8});
        crab.shadow=true;
        yield* crabWalk(s,crab,s.mark+240,9,428);
        s.remove(crab);
      },
      function*() {
        const turtle=s.add('turtle',960,432,{s:.9,ripple:true});
        yield s.to(turtle,{x:s.mark+150,y:396},16,{smooth:false});
        turtle.ripple=false;turtle.shadow=true;
        yield 9;
        s.play('turtle');
        turtle.flip=-1;
        yield s.to(turtle,{x:980,y:436},18,{smooth:false});
        s.remove(turtle);
      },
      // No gull comes through a roof to sit on him.
      ...home ? [] : [function*() {
        const gull=s.add('bird',-40,120,{s:.8,flap:8,flip:-1});
        yield s.to(gull,{x:s.mark+16,y:365},4);
        gull.p='gull-rest';gull.flap=0;gull.rests=1;
        s.play('gull-land');
        yield s.between(12,20);
        gull.p='bird';gull.flap=9;gull.rests=0;
        yield s.to(gull,{x:1020,y:90},4.5);
        s.remove(gull);
      }],
      passerBy,
      // He turns over.
      function*() {
        s.stop(z);
        s.play('grumble');
        s.lying={...s.lying,pose:s.lying.pose==='belly' ? 'chest' : 'belly'};
        yield 2;
        z=s.run(snore(s));
        still=true;
      },
      function*() {s.play('laugh');yield 1;s.play('mutter');yield 2;still=true;},
    );
    if(night) quiet.push(function*() {
      // They come up past his light on either side, not through it.
      const lamp=s.world.nightLight, fire=lamp && !lamp.held && lamp.kind!=='disco' ? nightFoot(lamp).x-9 : NaN;
      const past=at=>Math.abs(at-fire)<42 ? fire+(at<fire ? -42 : 42) : at;
      const glows=Array.from({length:6},(_,i)=>s.add('jelly',past(s.mark-150+i*74),470,{s:.5,o:0,layer:'glow',bob:4}));
      s.play('jelly-chord');
      glows.forEach((j,i)=>s.to(j,{y:330-i%3*38,o:.85,x:j.x+20},12+i));
      yield 26;
      glows.forEach((j,i)=>s.to(j,{y:120,o:0},14+i));
      yield 20;
      glows.forEach(j=>s.remove(j));
    });
    const ghostly=quiet[0]===ghostTakesTheTreasure ? [quiet.shift()] : [];
    const shuffled=list=>{
      list=[...list];
      for(let i=list.length-1;i>0;i--) {const j=Math.floor(s.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
      return list;
    };
    // One visitor after another. On some nights he dreams once, somewhere among them, and on most he just sleeps.
    const left=()=>total-26-(s.t-began), dream=dreamFrom(s,sleepDreams,dreamsIn.long);
    let next=[], toDream=Boolean(dream);
    yield 5;
    while(left()>60) {
      if(!next.length) next=shuffled(quiet);
      next.splice(1,0,...ghostly.splice(0));
      if(toDream) {next.splice(1+Math.floor(s.random()*2),0,dream[1]);toDream=false;}
      yield* next.shift()(s,{home,up});
      yield still ? s.between(2,5) : s.between(6,12);
      still=false;
    }
    // And something small until he wakes.
    while(left()>19) {
      yield* passerBy();
      yield s.between(5,9);
    }
    yield ()=>s.t-began>total-26;

    // For once nobody wakes him. He just wakes up.
    s.stop(z);
    hasSlept(s);
    s.quietly=true;
    yield* s.act(['sit',.2,'yawn']);
    s.lying=null;
    yield 1.2;
    if(home) yield* outOfTheHut(s);
    yield* s.act(['ready',.8],['high',2.2,'yawn'],['wide',1.4,'sigh'],['high',1.2,'hum'],['scan',1.4],['wave',1.1,'whistle']);
    if(mat) yield* rollUpMat(s,mat,ground);
    if(mat) yield* s.stash();
    yield* s.go(330);
  },
});

// Supper ----------------------------------------------------------------------

// A scene that sets things up around his mark needs that much beach free of his night light. go() would stop him
// beside the light and leave everything else where it was, out of his reach. So the whole of it moves over.
function clearMark(s,left,right) {
  const lamp=s.world.nightLight;
  if(!lamp || lamp.held || ['moon','plankton','disco'].includes(lamp.kind) || typeof nightFoot!=='function') return s.mark;
  const {x}=nightFoot(lamp);
  if(x<s.mark-left || x>s.mark+right) return s.mark;
  return x<450 ? x+left : x-right;
}

pastimes.set('Catch of the day',{
  length:{relaxed:5,lively:3.5,wild:2.5},
  when:world=>world.fish>=2,
  *play(s) {
    const fires=()=>Math.max(.45,s.pace);
    s.mark=clearMark(s,88,165);
    const gx=s.mark+60;
    yield* s.stash(['grill',propSize.grill]);
    yield* s.go(s.mark);
    yield* s.act(['ready',.4],['crouch',.8]);
    s.hold();
    const grill=s.add('grill',gx,394,{s:propSize.grill,shadow:true,layer:'back'});
    s.play('wood-thump');
    yield* s.act(['crouch',.8],['raise',.5],['strike',.35,'hammer'],['raise',.4],['strike',.3,'hammer'],['crouch',1.1,'blow'],['crouch',.9,'blow']);
    const flames=s.add('flames',gx,387,{s:.65,eaten:1,layer:'back'});
    const light=s.add('glow',gx,372,{layer:'glow',o:0,draw(ctx,{x:px,y:py},beat) {glow(px,py,46+Math.sin(beat*9)*4,'rgba(255,176,92,.42)');}});
    s.play('fire');
    s.to(light,{o:1},1);
    yield s.to(flames,{eaten:0},1);
    yield* s.act(['high',1,'laugh'],['ready',.5]);
    yield* s.stash(['bucket',1.1]);
    s.catch=s.world.fish;
    yield* s.go(s.mark);
    s.face=-1;
    yield* s.act(['crouch',.7]);
    const n=Math.min(3,s.world.fish);
    const bucket=addBucket(s,s.world.fish);
    bucket.x=s.mark-48;
    s.catch=0;
    s.hold();
    s.play('bucket-sand');
    const cooking=[];
    for(let i=0;i<n;i++) {
      s.face=-1;
      yield* s.act(['crouch',.7]);
      bucket.count--;
      s.world.fish--;
      s.hold(['fish',.7]);
      s.play('fish-wriggle');
      s.face=1;
      yield* s.act(['ready',.5],['bend-deep',.55]);
      s.hold();
      cooking.push(s.add('fish',gx-11+i*11,375,{s:.62,a:.04}));
      s.play('pan-sizzle');
      yield .6;
    }
    s.face=1;
    const smoke=s.run(function*() {
      while(true) {
        const puffed=s.add('puff',gx+s.between(-10,10),350,{s:.5,o:.55});
        s.run(function*() {yield s.to(puffed,{x:puffed.x+s.between(-16,22),y:298,s:1.2,o:0},3.4);s.remove(puffed);}());
        if(s.chance(.3)) s.play('pan-sizzle');
        yield s.between(.9,1.8);
      }
    }());
    // The tablet has found its calling as a tray.
    if(s.world.tablet>0) {
      s.play('paper');
      s.hold(['tablet',1,1.4]);
      yield* s.act(['offer',1.2],['ready',.5]);
    } else yield* s.act(['sit',1]);
    yield* s.act(['sit',12*fires(),'hum'],['ready',.5]);
    for(const fish of cooking) {
      s.strike('bend-deep');
      s.play('pan-flip');
      yield s.to(fish,{a:fish.a+Math.PI*2},.6,{arc:24,smooth:false});
      fish.p='grilled-fish';
      fish.a=0;
      yield .5;
    }
    yield* s.act(['offer',1.2,'whistle'],['sit',9*fires()]);

    // A gull has smelled it from the next ocean over.
    const gull=s.add('bird',1010,90,{s:.85,flap:9});
    s.play('bird');
    s.to(gull,{x:gx+50,y:300},2.6);
    yield 1.6;
    yield* s.act(['ready',.4,'hey']);
    s.hold(['baton',1.1,.2]);
    yield s.to(gull,{x:gx+26,y:338},.6);
    yield* s.act(['windup',.4],['release',.15,'whoosh']);
    if(s.chance(.75)) {
      s.play('bonk');
      s.run(puff(s,gull.x,gull.y,1));
      s.play('gull-alarm');
      s.to(gull,{x:1040,y:60,a:6},1.5,{smooth:false});
      yield* s.act(['release',.6],['high',1.6,'laugh'],['wave',.9]);
    } else {
      // So be it. There is enough for two, as long as it asks nicely.
      s.play('gull-land');
      yield s.to(gull,{x:gx+62,y:392},.5);
      gull.flap=0;gull.p='gull-rest';gull.shadow=true;
      yield* s.act(['ready',.8,'huh'],['scan',.8]);
    }
    s.hold();
    s.stop(smoke);

    // And nothing goes wrong.
    yield* s.act(['ready',.4]);
    for(const [i,fish] of cooking.entries()) {
      yield* s.act(['bend-deep',.55]);
      s.remove(fish);
      s.hold(['grilled-fish',.8]);
      if(i===1 && gull.p==='gull-rest') {
        yield* s.act(['offer',.7],['release',.1]);
        s.hold();
        const treat=s.add('grilled-fish',s.x+42,s.y-58,{s:.8,shadow:392});
        yield s.to(treat,{x:gull.x-6,y:gull.y-16},.6,{arc:18});
        s.remove(treat);
        s.play('bird');
        yield* s.act(['wave',1,'laugh']);
        gull.p='bird';gull.flap=9;gull.shadow=false;
        s.to(gull,{x:1040,y:80},3);
        continue;
      }
      s.strike('sit');
      for(let bite=0;bite<4;bite++) {
        yield 1.3*fires()+.5;
        s.play(bite%2 ? 'slurp' : 'cake-sand');
        s.dy=-1.5;yield .12;s.dy=0;
        s.hold(['grilled-fish',.8]);s.held[0].eaten=(bite+1)/5;
      }
      s.hold();
      yield* s.act(['sit',1.4,s.choose(['hum','sigh','laugh'])],['ready',.4]);
    }
    for(let i=0;i<3;i++) {note(s);yield .4;}
    const nap=9.5*Math.max(.6,fires());
    // Nobody dozes off in the rain, or twice in one afternoon.
    if(!sleepy(s) || s.rainWithin(nap+10)>wet) yield* s.act(['sit',8*fires(),'sigh'],['gaze',nap,'grumble']);
    else {
      yield* s.act(['sit',8*fires(),'sigh'],['sleep',.5]);
      yield* asleepFor(s,nap);
    }
    yield* s.act(['sit',1.2,'huh'],['ready',.6],['high',1.8,'yawn'],['ready',.4]);
    s.play('fizz');
    s.to(flames,{eaten:1},1.4);
    s.to(light,{o:0},1.4);
    s.face=-1;
    yield* s.act(['crouch',.8]);
    s.remove(bucket);
    s.catch=bucket.count;
    s.hold(['bucket',1.1]);
    yield* s.act(['ready',.5]);
    s.face=1;
    yield* s.act(['reach',.8],['crouch',.8]);
    s.remove(flames);
    s.remove(grill);
    s.hold(['grill',propSize.grill],['bucket',1.1,0,[5,-30]]);
    yield* s.stash();
    s.catch=0;
    yield* s.go(330);
  },
});

// The tablet ------------------------------------------------------------------

pastimes.set('No service',{
  length:{relaxed:4.5,lively:3.2,wild:2.4},
  sand:[440,560],
  when:world=>world.tablet===1 || world.tablet===2 && world.round%3===0,
  *play(s) {
    const slow=Math.max(.5,s.pace);
    yield* s.stash(['tablet',1]);
    yield* s.go(s.mark);
    const sit=function*() {yield* s.act(['crouch',.6],['sit',.8]);};
    const shake=function*(times) {
      for(let i=0;i<times;i++) {s.hold(['tablet',1,i%2 ? -.45 : .45]);s.play('boot-drip');yield .16;}
      s.hold(['tablet',1]);
    };
    yield* sit();
    for(let i=0;i<3;i++) yield* s.act(['sit',.8*slow+.3,'tablet-tap']);
    yield* s.act(['sit',2*slow,'huh'],['offer',.6]);
    yield* shake(7);
    yield* s.act(['listen',1.5],['offer',.9,'blow']);
    yield* sit();
    for(let i=0;i<4;i++) yield* s.act(['sit',.5,'tablet-tap']);
    yield* s.act(['sit',4*slow,'sigh'],['ready',.4]);
    // The old method.
    s.hold(['tablet',1]);
    yield* s.act(['raise',.6],['strike',.4,'bonk'],['raise',.5],['strike',.4,'bonk'],['crouch',1.2]);
    s.tabletLit=0;
    const lit=s.add('glow',0,0,{layer:'glow',o:0,draw(ctx) {
      const at=s.screenAt;
      if(at) glow(at.x,at.y,34,'rgba(160,214,255,.42)');
    }});
    s.play('tablet-on');
    s.hold(['tablet-on',1]);
    s.to(lit,{o:1},1);
    s.world.tablet=2;
    yield* s.act(['offer',1.8,'gasp'],['high',1.8,'laugh'],['offer',1]);
    // It works. It wants a SIM card.
    s.hold(['tablet-nosim',1]);
    s.play('tablet-error');
    yield* s.act(['offer',2.4*slow+.6,'huh']);
    yield* sit();
    for(let i=0;i<3;i++) yield* s.act(['sit',.7,'tablet-tap'],['sit',.9,'tablet-error']);
    yield* s.act(['point',1.2,'grumble'],['ready',.5]);
    // Maybe it is better over here.
    s.run(function*() {
      const crab=s.add('crab',s.mark+250,424,{s:.8,shadow:true});
      // It waits where he is not about to walk, and comes closer when he has gone the other way.
      yield* crabWalk(s,crab,s.mark+146,3.5,400);
      yield ()=>s.x<s.mark;
      yield* crabWalk(s,crab,s.mark+70,3.5,393);
      yield ()=>s.waved;
      yield 1;
      yield* crabWalk(s,crab,s.mark+260,6,430);
      s.remove(crab);
    }());
    for(const [spot,face] of [[s.mark+90,1],[s.mark-70,-1],[s.mark+10,1]]) {
      yield* s.go(spot,ground,face);
      yield* s.act(['high',1.6*slow+.6],['wave',1.2*slow+.5,'tablet-error'],['offer',1,'sigh']);
    }
    // Up on one leg. Higher is better.
    s.run(function*() {for(let i=0;i<20;i++) {s.dy=-Math.abs(Math.sin(i*.8))*5;yield .12;}s.dy=0;}());
    yield* s.act(['high',2.4,'strain'],['offer',1.2,'tablet-error'],['ready',.8,'grumble']);
    // Well, the crab would like to see.
    yield* s.act(['crouch',1,'huh']);
    s.hold(['tablet-on',1]);
    s.play('tablet-on');
    s.waved=true;
    yield* s.act(['crouch',3*slow],['sit',1,'laugh'],['sit',5*slow,'hum']);
    // It does make a very good mirror.
    s.hold(['tablet',1]);
    s.play('tablet-error');
    s.to(lit,{o:0},.6);
    yield* s.act(['offer',1.5,'huh'],['high',1.2],['offer',1.6,'whistle'],['wide',1.2,'sigh'],['ready',.5]);
    yield* s.stash();
    yield* s.go(330);
  },
});

// From above ------------------------------------------------------------------

const parcels=['vanity','trunk','pie'];
pastimes.set('Special delivery',{
  sand:[450,500],
  length:{relaxed:5,lively:4,wild:3.2},
  *play(s) {
    const what=!s.world.vanity ? 'vanity' : !s.world.trunk ? 'trunk' : 'pie';
    s.mark=clearMark(s,160,180);
    const landing=s.mark+82;
    yield* s.go(s.mark);
    yield* s.act(['ready',1],['crouch',.6],['sit',7*s.pace,'hum']);
    s.play('plane');
    yield 1.4;
    yield* s.act(['sit',.8,'huh'],['ready',.4],['scan',1.4]);
    const plane=s.add('plane',-60,66,{s:.8});
    s.run(function*() {yield s.to(plane,{x:1030,y:50},9,{smooth:false});s.remove(plane);}());
    s.strike('wave');
    s.play('hey');
    yield 1.2;
    yield* s.act(['high',1.2,'hey'],['wave',1]);
    // It does not stop. Something else does.
    yield ()=>plane.x>=landing-44;
    const high=plane.y+9;
    const crate=s.add('crate',landing-50,high,{s:.3,shadow:396});
    const canopy=s.add('parachute',crate.x,high,{s:.05,shadow:396,contact:false});
    const fall=s.run(function*() {
      const start=s.t;
      while(true) {
        const p=Math.min(1,(s.t-start)/8);
        const swing=Math.sin((s.t-start)*1.5)*(1-p*.75);
        // Small under the belly of the plane, full size once the canopy has filled.
        crate.s=mix(.3,1,ease(Math.min(1,(s.t-start)/1.6)));
        canopy.s=mix(.05,1,ease(Math.min(1,Math.max(0,(s.t-start-.3)/1.3))));
        crate.x=landing-50*(1-p)+swing*20;
        crate.y=mix(high,396,p);
        crate.a=swing*.16;
        canopy.x=crate.x-swing*10*crate.s;
        canopy.y=crate.y-40*crate.s;
        canopy.a=swing*.1;
        yield;
      }
    }());
    yield 1.5;
    yield* s.act(['scan',1.5,'huh'],['wide',1.2,'gasp']);
    yield* s.go(s.mark+70,ground,-1,1.5);
    yield* s.act(['scan',.8]);
    yield* s.go(s.mark-30,ground,1,1.7);
    yield* s.act(['crouch',.4]);
    yield ()=>crate.y>=395.5;
    s.stop(fall);
    crate.x=landing;crate.y=396;crate.a=0;crate.shadow=true;
    s.play('crash');
    s.run(puff(s,landing-18,396,1.6));
    s.run(puff(s,landing+18,396,1.6));
    s.run(function*() {yield s.to(canopy,{x:landing+82,y:351,a:1.42},1.7);canopy.contact=true;yield 4;canopy.contact=false;yield s.to(canopy,{x:1060,y:416},11);s.remove(canopy);}());
    yield* s.act(['crouch',1.4,'gasp'],['ready',.7]);
    yield* s.go(s.mark+22);
    yield* s.act([pushPose(crate),.7,'huh'],['listen',1.2],[pushPose(crate),.5,'wood-thump'],['ready',.6]);
    yield* s.stash(['hammer',1]);
    yield* s.go(s.mark+30);
    for(let i=0;i<3;i++) {
      yield* s.act(['raise',.4],['strike',.3,'hammer']);
      crate.a=i%2 ? .04 : -.04;
    }
    s.play('crash');
    crate.a=0;
    crate.p='crate-open';
    s.run(puff(s,landing,390,1.3));
    s.hold();
    yield* s.act(['ready',.7],['scan',1.2,'huh']);
    if(what==='pie') {
      // All that, for this.
      yield* s.act(['reach',1.1]);
      s.hold(['pie',propSize.pie]);
      yield* s.act(['offer',1.5,'gasp'],['high',1.6,'laugh']);
      // Room for his legs before he sits down in front of the crate.
      yield* s.go(s.mark+8);
      yield* s.act(['crouch',.5],['sit',.8]);
      for(let i=0;i<5;i++) {s.play(i%2 ? 'slurp' : 'cake-sand');s.hold(['pie',propSize.pie]);s.held[0].eaten=i/5;yield 1.6*Math.max(.5,s.pace);}
      s.hold();
      yield* s.act(['sit',2,'sigh'],['ready',.5],['wide',1,'hum']);
    } else {
      // It comes out beside the crate, on the side of the palm, and he makes room for it.
      const beside=landing-128;
      yield* s.go(beside-roomBeside({p:what,s:keepsakeSize[what]}),ground,1,1.2);
      const item=s.add(what,landing,372,{s:.5});
      s.play('wood-water');
      yield s.to(item,{x:beside,y:396,s:keepsakeSize[what]},1,{arc:26});
      item.shadow=true;
      yield* s.act(['wide',1.5,'gasp'],['ready',.8],['scan',1.2,'huh']);
      if(what==='vanity') {
        s.vanityLights=s.add('glow',item.x,item.y-46,{layer:'glow',o:0,draw:vanityGlow,of:item});
        yield* s.go(item.x-roomBeside(item));
        s.play('antenna-click');
        yield* s.act(['reach',.7]);
        s.to(s.vanityLights,{o:1},.5);
        yield* s.act(['ready',1.1,'gasp'],['wide',1.2,'laugh'],['listen',1.1],['high',1.2],['scan',1.4,'huh'],['ready',1,'whistle']);
      } else {
        yield* s.go(item.x-roomBeside(item));
        item.p='trunk-open';
        s.play('wood-thump');
        yield* s.act(['crouch',1.2]);
        s.hold(['cloth',1]);
        yield* s.act(['offer',1.2,'huh'],['high',1.4,'laugh']);
        // Each one is in his hand first, and on his head after that.
        s.hold(['wizard-hat',1]);
        yield* s.act(['offer',.6]);
        s.hold();
        s.hat={p:'wizard-hat',s:1,a:.05};
        yield* s.act(['ready',1.2,'cloth'],['wide',1.2]);
        s.hat=null;
        s.hold(['wizard-hat',1]);
        yield* s.act(['offer',.6]);
        s.hold(['crown',1]);
        yield .5;
        s.hold();
        s.hat={p:'crown',s:1,a:0};
        yield* s.act(['ready',1.2,'cloth'],['high',1.4,'laugh']);
        s.hat=null;
        s.hold(['crown',1]);
        yield* s.act(['offer',.6],['crouch',.6]);
        s.hold();
        item.p='trunk';
        s.play('wood-thump');
      }
      // Not out here, though. It goes behind the palm for when he needs it.
      yield* s.act(['ready',2*Math.max(.5,s.pace)],['scan',1.6,'huh']);
      if(what==='vanity') {
        yield s.to(s.vanityLights,{o:0},.6);
        s.remove(s.vanityLights);
      }
      yield* stow(s,item);
      s.world[what]=true;
      yield* s.act(['high',1.1,'laugh']);
    }
    // A good crate is a good crate. The lid goes back on first.
    yield* s.go(crate.x-roomBeside(crate),ground,1);
    yield* s.act(['crouch',.7]);
    crate.p='crate';
    s.play('wood-thump');
    yield .4;
    yield* stow(s,crate);
    s.world.drops++;
    yield* s.go(330);
  },
});

const vanityGlow=(ctx,{x:px,y:py})=>{
  for(let i=0;i<9;i++) {
    const turn=Math.PI*(1.12+i*.095*1);
    glow(px+Math.cos(turn)*21,py+Math.sin(turn)*17,9,'rgba(255,232,170,.5)');
  }
  glow(px,py,52,'rgba(255,220,150,.26)');
};

// The raft --------------------------------------------------------------------

const mastTop=[822,273], bowLashing=[776,349];

pastimes.set('The raft has plans',{
  length:{relaxed:2.8,lively:2.5,wild:2.2},
  when:(world,darkness)=>darkness<.5,
  *play(s) {
    const slow=Math.max(.5,s.pace), {raft}=s;
    const slide=(x,seconds)=>s.to(raft,{x},seconds);
    yield* s.go(s.mark);
    yield* s.act(['ready',.8],['crouch',.6],['sit',4*slow,'hum']);
    const idle=s.run(fidget(s));
    yield 16*slow;
    s.stop(idle);
    s.dy=0;
    s.strike('sit');
    // It tries the water. It stops when he looks.
    s.play('rope-creak');
    yield slide(6,1.8);
    s.play('wood-drag');
    yield* s.act(['point',1.6,'huh']);
    yield slide(0,2.2);
    yield* s.act(['sit',5*slow,'whistle']);
    const gull=s.add('bird',1010,120,{s:.8,flap:9});
    yield s.to(gull,{x:mastTop[0],y:mastTop[1]},4.5);
    gull.p='gull-rest';gull.flap=0;gull.on=mastTop;
    s.play('gull-land');
    yield* s.act(['sit',1.4],['ready',.5],['wave',1.3,'hey'],['ready',.6],['crouch',.5]);
    // He turns his back on it, which is all it was waiting for.
    s.face=-1;
    s.strike('sit');
    s.play('hum');
    yield 3*slow;
    s.play('wood-water');
    slide(36,11);
    yield 5;
    s.play('rope-creak');
    yield 6;
    s.play('bird');
    yield* s.act(['ready',.7,'huh']);
    s.face=1;
    yield* s.act(['scan',1.3],['wide',1.2,'gasp']);
    slide(50,7);
    yield* s.go(744,378,1,1.9);
    yield* s.act(['reach',1.2,'strain'],['ready',.5],['reach',1.3,'strain'],['high',1.2,'hey'],['scan',1.2,'grumble']);
    // There is one thing on the island with a long enough reach.
    yield* s.stash(['rod',1.06,.1]);
    yield* s.go(716);
    const cast=function*(to,seconds,arc) {
      s.hold(['rod',1.06,.2]);
      yield* s.act(['ready',.5],['windup',s.between(.8,1.2)],['release',.12,'cast-line']);
      const hook=s.add('bobber',s.x+63,s.y-87,{s:1});
      s.float=hook;
      s.lineOut=true;
      yield s.to(hook,{x:to[0],y:to[1]},seconds,{arc,smooth:false});
      return hook;
    };
    const cut=hook=>{s.remove(hook);s.float=null;s.lineOut=s.taut=false;};
    for(let misses=s.chance(.4) ? 2 : 1;misses>0;misses--) {
      const short=yield* cast([s.between(790,802),396],.7,34);
      s.play('bobber');
      s.run(splashAt(s,short.x,short.y,.6));
      short.ripple=true;
      yield* s.act(['ready',1.1,'grumble'],['windup',.5,'reel-line']);
      yield s.to(short,{x:s.x+50,y:s.y-40},.5,{arc:20,smooth:false});
      cut(short);
    }
    const hook=yield* cast([bowLashing[0]+raft.x,bowLashing[1]],.8,44);
    hook.on=bowLashing;
    s.play('wood-thump');
    s.taut=true;
    yield* s.act(['ready',.8],['wide',.1,'laugh']);
    const pull=function*(x,cue) {
      yield* s.act(['reach',.7,'reel-line','pull']);
      s.strike('windup');
      s.play(cue);
      s.run(splashAt(s,768+raft.x,360,.6));
      for(let k=0;k<5;k++) {s.dx-=1.2;yield .05;}
      yield slide(x,1.3);
      for(let k=0;k<5;k++) {s.dx+=1.2;yield .05;}
    };
    yield* pull(42,'strain');
    yield* pull(33,'line-twang');
    // It has other ideas, and takes him along for a few steps.
    s.strike('reach');
    s.play('gasp');
    slide(47,1.8);
    for(let i=0;i<18;i++) {s.dx+=1.5;if(i%5===0) s.run(puff(s,s.x+s.dx-14,s.y-1,.6));yield .1;}
    s.strike('windup');
    s.play('strain');
    yield 1.1;
    for(let i=0;i<9;i++) {s.dx-=s.dx/(9-i);yield .08;}
    yield* pull(34,'rope-creak');
    yield* pull(22,'strain');
    yield* pull(10,'line-twang');
    s.strike('windup');
    s.play('strain');
    yield slide(0,.7);
    s.play('wood-thump');
    s.run(splashAt(s,772,360,1));
    cut(hook);
    gull.on=null;
    gull.p='bird';gull.flap=12;
    s.play('gull-alarm');
    s.run(function*() {yield s.to(gull,{x:1020,y:90},3.4);s.remove(gull);}());
    for(let i=0;i<6;i++) {s.dx-=3;yield .04;}
    s.play('bonk');
    yield* s.act(['sit',1.5,'ouch'],['point',1.1,'laugh']);
    s.dx=0;
    yield* s.act(['ready',.4],['high',1.2,'applause'],['ready',.5]);
    // A word with the raft.
    yield* s.go(740,384);
    yield* s.act(['offer',.9,'grumble'],['ready',.4],['offer',.8,'grumble'],['ready',.8]);
    yield* s.stash();
    yield* s.go(664);
    yield* s.act(['ready',.7],['crouch',.6],['sit',5*slow,'hum']);
    s.play('rope-creak');
    yield slide(4,1.4);
    yield* s.act(['point',1.2,'hey']);
    yield slide(0,.8);
    yield* s.act(['sit',4*slow,'whistle'],['crouch',.5],['ready',.8]);
  },
});
