'use strict';

function createLocomotion(walk, standing, front, ground) {
  const {CastawayController,STATES}=CastawayRig;
  const {walkFrames,stride,feetTogether}=castawayLandmarks;
  const frame=(source,index,duration)=>({
    ...source.frames[index],sheetId:source===walk?'walk':source===front?'front':'standing',duration
  });
  const walkSpeed=64;
  const bushEdge=[278,333];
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
    begin(destination, destinationY=ground, pace=1, arrivalFacing=1) {
      controller.walkSpeed=walkSpeed*pace;
      previousTime=0;
      arrivedAt=null;
      // Existing scene layouts put props to the right of the performance mark.
      // The stash is behind the palm, so he goes around the back of its bushes.
      const behindPalm=(x,y)=>x<bushEdge[0] && y<bushEdge[1]+16;
      const via=behindPalm(controller.x,controller.y)!==behindPalm(destination,destinationY) ? bushEdge : null;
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
