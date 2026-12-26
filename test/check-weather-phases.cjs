const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ease, mix } = require('../app/episodes.js');
const source = fs.readFileSync(path.join(__dirname,'../app/environment.js'),'utf8');
const {weatherAt, weatherPhasesAt, advanceWeatherPhases} = vm.runInNewContext(
  source + '\n({weatherAt, weatherPhasesAt, advanceWeatherPhases});', {ease,mix}
);
let previous;
let previousTime;
const maxRate = {oceanWave:2, oceanGlint:17};
for(let frame=0; frame<=8*60*60*10; frame++) {
  const time = 55 + frame/10;
  const next = advanceWeatherPhases(previous,previousTime,time,weatherAt(time));
  if(previous) {
    for(const name of Object.keys(next)) {
      const delta = next[name]-previous[name];
      assert(delta > 0 && delta <= (maxRate[name] ?? 1.6)*.1, name+' jumped at '+time);
    }
  }
  previous = next;
  previousTime = time;
}
const resumed = advanceWeatherPhases(previous,previousTime,previousTime+3600,weatherAt(previousTime+3600));
for(const name of Object.keys(resumed)) assert(resumed[name]-previous[name] <= (maxRate[name] ?? 1.6)*.25, name+' jumped after resume');
console.log('Weather phases advanced smoothly over eight simulated hours and a resume.');
const restartTime = 1797124000;
const before = weatherPhasesAt(restartTime);
const next = weatherPhasesAt(restartTime+.1);
for(const name of Object.keys(next)) {
  assert(next[name]>before[name] && next[name]-before[name]<=(maxRate[name]??1.6)*.1);
}
console.log('Absolute weather phases stay continuous across a simulated relaunch.');

const {skyStartAt,islandClock}=vm.runInNewContext(
  fs.readFileSync(path.join(__dirname,'../app/lighting.js'),'utf8')+'\n({skyStartAt,islandClock});',{ease,mix}
);
const started=skyStartAt(restartTime*1000);
for(const duration of [1,20,479,480,1700,14400]) {
  const resumedSky=skyStartAt(restartTime*1000+duration*1000);
  const live=islandClock(duration,started.hour,started.lunarDay);
  const relaunched=islandClock(0,resumedSky.hour,resumedSky.lunarDay);
  for(const key of ['hour','darkness','moonX','moonY','lunarAngle','sunX','sunY','moonRoute']) {
    assert(Math.abs(live[key]-relaunched[key])<1e-5,`Sky ${key} changes on relaunch after ${duration}s`);
  }
}
const fullMoon=islandClock(0,0,14.765);
const newMoon=islandClock(0,0,0);
assert(fullMoon.moonHeight>.99 && fullMoon.moonlight>.99);
assert(newMoon.moonHeight<.0001 && newMoon.moonlight===0);
assert(islandClock(0,7,0).sunX>480 && islandClock(0,17,0).sunX<480);
assert(fullMoon.moonX>islandClock(0,4,14.765).moonX);
// The sun and the moon are two lights. Nothing may offer a blend of where they are.
assert(!('lightX' in fullMoon));
console.log('Sky time, lunar phase, and light position continue across relaunch.');
