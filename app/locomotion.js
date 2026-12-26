'use strict';

// The way from one place on the sand to another, round everything that stands there for days or nights: the shortest one
// that passes in front of a thing or behind it. What he walks up to or away from does not count at that end, unless it is
// between him and where he is going: then he first steps up or down the beach beside it.
// A thing is {x,foot,half,front,back}: where it stands, and how far beside, before and behind it his feet stay.
function wayRound(from,to,standing,onSand=()=>true) {
  // Someone who starts above or below a thing has no need to step aside first, unless there is no other way.
  return wayPast(from,to,standing,onSand,false) ?? wayPast(from,to,standing,onSand,true) ?? [];
}
function wayPast(from,to,standing,onSand,aside) {
  standing=standing.map(thing=>{
    const {x,foot,half,front,back}=thing, near=[from,to].filter(([,y])=>aside || y<foot+front && y>foot-back).map(([at])=>Math.abs(at-x)).filter(gap=>gap>14 && gap<half);
    return near.length && (from[0]-x)*(to[0]-x)<0 ? {...thing,half:Math.min(...near)} : thing;
  });
  const beside=([x,y],{x:at,foot,half,front,back})=>Math.abs(x-at)<half && y<foot+front && y>foot-back;
  const clear=(a,b,ends)=>standing.every(thing=>{
    if(ends.some(end=>beside(end,thing))) return true;
    const {x,foot,half,front,back}=thing;
    // Beside a thing already, he may always go further away from it, or come from there.
    if(aside && ends.some(end=>{const other=end===a ? b : a, gap=end[0]-x;return Math.abs(gap)>14 && (other[0]-end[0])*gap>=0;})) return true;
    if(Math.max(a[0],b[0])<=x-half+.01 || Math.min(a[0],b[0])>=x+half-.01) return true;
    // The piece of this line that is as far left or right as the thing is.
    const [p,q]=[x-half,x+half].map(edge=>(edge-a[0])/((b[0]-a[0]) || 1e-6)).sort((one,two)=>one-two), t0=Math.max(0,p), t1=Math.min(1,q);
    if(t0>=t1) return true;
    const y0=a[1]+(b[1]-a[1])*t0, y1=a[1]+(b[1]-a[1])*t1;
    return Math.min(y0,y1)>=foot+front || Math.max(y0,y1)<=foot-back;
  });
  if(clear(from,to,[from,to])) return [];
  const way=Math.sign(to[0]-from[0]) || 1, low=Math.min(from[0],to[0])-4, high=Math.max(from[0],to[0])+4;
  // He never walks backwards, so all bends lie between the two places.
  const corners=standing.flatMap(({x,foot,half,front,back})=>[x-half,x+half].flatMap(at=>[[at,foot+front],[at,foot-back]]))
    .filter(([x,y])=>x>low && x<high && onSand(x,y)).sort((a,b)=>way*(a[0]-b[0]));
  const spots=[from,...corners,to], best=spots.map((_,i)=>i ? null : {length:0,bends:[]});
  for(let i=1;i<spots.length;i++) for(let j=0;j<i;j++) {
    if(!best[j] || !clear(spots[j],spots[i],[from,to].filter(end=>end===spots[j] || end===spots[i]))) continue;
    const length=best[j].length+Math.hypot(spots[i][0]-spots[j][0],spots[i][1]-spots[j][1]);
    if(!best[i] || length<best[i].length-1e-6) best[i]={length,bends:j ? [...best[j].bends,spots[j]] : []};
  }
  return best.at(-1)?.bends;
}

function createLocomotion(walk, standing, front, ground) {
  const {CastawayController,STATES}=CastawayRig;
  const {walkFrames,stride,feetTogether}=castawayLandmarks;
  const frame=(source,index,duration)=>({
    ...source.frames[index],sheetId:source===walk?'walk':source===front?'front':'standing',duration
  });
  const walkSpeed=64;
  const bushEdge=[285,339];
  const idle=frame(standing,0,.12);
  const loop=first=>({loop:true,frames:Array.from({length:walkFrames},(_,index)=>frame(walk,first+index,.04))});
  const controller=new CastawayController({
    startX:410,startY:ground,walkSpeed,stridePixelsPerCycle:stride*walk.scale,
    restPhase:feetTogether,easeDistance:15,
    normalizeScaleToCanonical:false,
    sheets:{walk:walk.sheet,standing:standing.sheet,front:front.sheet},
    clips:{
      idle:{loop:true,frames:[idle]},
      turn:{frames:[{...idle,duration:.08},frame(front,0,.10),{...idle,duration:.08}]},
      walk_loop:loop(0),
      carry_loop:loop(walkFrames),
      stop_plant:{frames:[idle]},
    },
  });
  let previousTime=0;
  let arrivedAt=null;
  return {
    controller,
    carry(held) {controller.setWalkClip(held ? 'carry_loop' : 'walk_loop');},
    begin(destination, destinationY=ground, pace=1, arrivalFacing=1, standing=[]) {
      controller.walkSpeed=walkSpeed*pace;
      previousTime=0;
      arrivedAt=null;
      // Existing scene layouts put props to the right of the performance mark.
      // The stash is behind the palm, so he goes around the back of its bushes.
      const behindPalm=(x,y)=>x<bushEdge[0] && y<bushEdge[1]+10;
      const corner=behindPalm(controller.x,controller.y)!==behindPalm(destination,destinationY) ? bushEdge : null;
      const here=[controller.x,controller.y], there=[destination,destinationY], onSand=(x,y)=>y<=ground+3 && (typeof offSand!=='function' || offSand(x,y)<=0);
      const legs=(corner ? [[here,corner],[corner,there]] : [[here,there]]).map(leg=>wayRound(...leg,standing,onSand));
      const via=corner ? [...legs[0],corner,...legs[1]] : legs[0];
      controller.moveTo(destination,destinationY,{arrivalFacing,via});
    },
    advance(time) {
      while(previousTime+1e-6<time) {
        const step=Math.min(1/60,time-previousTime);
        controller.update(step);
        previousTime+=step;
        if(arrivedAt===null && controller.state===STATES.IDLE && controller.targetX===null) {
          arrivedAt=previousTime;
        }
      }
      return {arrivedAt, moving:controller.state===STATES.WALK_START || controller.state===STATES.WALK_LOOP};
    },
  };
}
