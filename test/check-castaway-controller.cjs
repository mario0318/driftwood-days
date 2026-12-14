const assert = require('node:assert/strict');
const { CastawayController, STATES } = require('../app/castaway-controller.js');
const frame = (extra={}) => ({
  sx:0,sy:0,sw:40,sh:80,duration:.05,
  anchors:{foot:{x:20,y:80},hip:{x:20,y:40},handR:{x:31,y:39}},
  ...extra,
});
const clip=(frames,loop=false)=>({frames,loop});
const clips={
  idle:clip([frame()],true),
  walk_loop:clip([frame(),frame(),frame()],true),
  stop_plant:clip([frame({duration:.18})]),
  turn:clip([frame({duration:.18})]),
  act:clip([frame()],true),
  exit:clip([frame()]),
  throw:clip([frame(),frame({releaseEvent:{propId:'bottle',impulse:{vx:20,vy:-15}}}),frame()]),
  release_first:clip([frame({releaseEvent:{propId:'bottle'}}),frame()]),
};
const rig=new CastawayController({clips,startX:200,startY:390});
const holdRig = new CastawayController({
  clips: { ...clips,
    walk_loop: clip([frame({sx:40}), frame({sx:80}), frame({sx:120})], true),
    stop_plant: clip([frame(), frame()]),
  },
  startX: 200, startY: 390, holdWalkFrameOnStop: true,
});
holdRig.moveTo(254, 390);
for (let tick = 0; tick < 180 && holdRig.state !== STATES.STOP_PLANT; tick++) {
  const lastWalkFrame = holdRig.getCurrentFrame();
  holdRig.update(1 / 60);
  if (holdRig.state === STATES.STOP_PLANT) assert.equal(holdRig.getCurrentFrame().sx, lastWalkFrame.sx);
}
assert.equal(holdRig.state, STATES.STOP_PLANT);
assert.equal(holdRig.x, 254);
const until=(test,limit=600)=>{
  for(let tick=0;tick<limit;tick++) {
    if(test()) return;
    rig.update(1/60);
  }
  assert.fail('Did not reach expected state: '+JSON.stringify(rig.getTelemetry()));
};
rig.moveTo(254,390);
assert.equal(rig.state,STATES.WALK_LOOP);
until(()=>rig.state===STATES.STOP_PLANT);
assert.equal(rig.x,254);
rig.update(.05);
assert.equal(rig.x,254);
until(()=>rig.state===STATES.IDLE);
rig.moveTo(194,390,{arrivalFacing:1});
assert.equal(rig.state,STATES.TURN);
assert.equal(rig.facing,1);
until(()=>rig.state===STATES.WALK_LOOP);
assert.equal(rig.facing,-1);
until(()=>rig.state===STATES.IDLE);
assert.equal(rig.x,194);
assert.equal(rig.facing,1);
rig.startAction({loopClip:'act',exitClip:'exit'});
rig.moveTo(194,410);
assert.equal(rig.state,STATES.ACTION_EXIT);
rig.update(.06);
assert.equal(rig.x,194);
assert.equal(rig.y,390);
until(()=>rig.state===STATES.IDLE);
assert.equal(rig.y,410);
rig.attachProp('bottle','handR');
const released=[];
rig.startAction({loopClip:'throw',onRelease:value=>released.push(value)});
rig.update(.13);
assert.equal(released.length,1);
assert.equal(released[0].x,205);
assert.equal(rig.getAttachedPropTransform('bottle'),null);
until(()=>rig.state===STATES.IDLE);
rig.attachProp('bottle','handR');
rig.startAction({loopClip:'release_first',onRelease:value=>released.push(value)});
assert.equal(released.length,2);
assert.throws(()=>rig.moveTo(Infinity,390),/finite coordinates/);
assert.throws(()=>new CastawayController({clips:{idle:clip([frame({sw:Infinity})])}}),/numeric sw/);
const startRig=new CastawayController({clips:{...clips,
  idle:clip([frame({drawScale:.18})],true),
  walk_start:clip([frame({duration:.1}),frame({duration:.1,moveFactor:.65})]),
  turn:clip([frame(),frame(),frame()]),
},startX:200,startY:390});
assert.equal(startRig.getFrameScale(startRig.getCurrentFrame()),.18);
startRig.moveTo(200,390);
assert.equal(startRig.state,STATES.IDLE);
startRig.moveTo(250,390);
startRig.update(.08);
assert.equal(startRig.x,200);
startRig.update(.04);
startRig.update(.1);
assert.equal(startRig.state,STATES.WALK_LOOP);
assert.equal(startRig.frameIndex,1);
const turnRig=new CastawayController({clips:{...clips,turn:clip([frame(),frame(),frame()])}});
turnRig.faceDirection(-1);
turnRig.update(.055);
assert.equal(turnRig.facing,1);
turnRig.update(.055);
assert.equal(turnRig.state,STATES.TURN);
assert.equal(turnRig.facing,-1);
console.log('Locomotion, turns, stable stops, queued movement, and prop release regression checks passed.');
