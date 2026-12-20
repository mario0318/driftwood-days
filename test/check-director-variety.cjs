'use strict';
// Runs the island through weeks of simulated use and looks at how far apart things are on the clock.
const assert = require('node:assert/strict');
const { episodes, makeDirector, holidayAt, historyLimit } = require('../app/episodes.js');

const minute = 6e4, hour = 60*minute, day = 24*hour;
const at = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime();
function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (1664525 * s + 1013904223) >>> 0) / 2 ** 32;
}
const surprises = new Set(['Engine trouble','Signal lost','Grand delivery','Up periscope']);
const grand = event => event[6] === 'rare' || surprises.has(event[0]);
const calm = new Set(['The long cast','Chapter after chapter','Dead to the world','Catch of the day','Lines in the sand','A clear head']);
const minutes = {'The long cast':19.5,'Chapter after chapter':8.5,'Dead to the world':13,'Catch of the day':2.2,'Special delivery':1.8,
  'The raft has plans':2.8,'No service':1.6,'Lines in the sand':6,'A clear head':5.8,'A roof of his own':5,'Something to wear':6,
  'Something for the collection':3,'Housewarming':6,'A chest in the water':3.5,'Somebody wants the chest':3};
const night = time => {const h = new Date(time).getHours(); return h >= 20 || h < 6;};
const quietMinutes = {relaxed:7,easy:5.6,lively:4.2,wild:2.5};

// Sessions are [start, length]. Like the real thing, he has some quiet after every scene, and the
// record goes through JSON every time the screensaver closes.
function live(sessions, {frequency='relaxed', seed=1, history={}, timers={}, days}={}) {
  const random = rng(seed), shown = [];
  let time = sessions[0][0], rested = true;
  const gap = {'Something for the collection':[30,70],'Something to wear':[36,76],'A roof of his own':[16,30]};
  const possible = title => title === 'A chest in the water' ? !timers.chest && time >= (timers.nextChest ?? 0) :
    title === 'Somebody wants the chest' ? Boolean(timers.chest) && time >= timers.chest :
    title in gap ? time >= (timers[title] ?? 0) : title !== 'Housewarming';
  for (const [start, length] of sessions) {
    time = Math.max(time, start);
    const pick = makeDirector(random, () => new Date(time), frequency, episodes, history,
      next => {history = JSON.parse(JSON.stringify(next));}, possible, () => time);
    while (time < start + length) {
      const event = rested ? episodes.find(e => e[0] === 'A quiet while') : pick(night(time) ? 1 : 0);
      assert(event, 'The director returned nothing');
      rested = rested ? false : event[0] === 'A quiet while';
      shown.push({event, title: event[0], time});
      if (gap[event[0]]) timers[event[0]] = time + (gap[event[0]][0] + random()*(gap[event[0]][1]-gap[event[0]][0]))*hour;
      if (event[0] === 'A chest in the water') timers.chest = time + (20+random()*44)*hour;
      if (event[0] === 'Somebody wants the chest') {timers.chest = 0; timers.nextChest = time + (36+random()*60)*hour;}
      time += (event[0] === 'A quiet while' ? quietMinutes[frequency]*(.8+random()*.5) : minutes[event[0]] ?? .8)*minute;
    }
  }
  return {shown, history, happened: shown.filter(({event,title}) => title !== 'A quiet while' && !calm.has(title))};
}
const gaps = list => list.slice(1).map((item,i) => item.time - list[i].time);
const closest = list => list.length > 1 ? Math.min(...gaps(list)) : Infinity;
const repeats = (list, test = () => true) => {
  const last = new Map();
  let least = Infinity;
  for (const item of list) if (test(item)) {
    if (last.has(item.title)) least = Math.min(least, item.time - last.get(item.title));
    last.set(item.title, item.time);
  }
  return least;
};
const hourly = (from, days, length, count) => Array.from({length:days*count}, (_, i) => [from + Math.floor(i/count)*day + 8*hour + (i%count)*(15*hour/count), length]);

const pace = {relaxed:1, easy:.765, lively:.5, wild:.2};
for (const frequency of ['relaxed','easy','lively','wild']) for (let seed = 1; seed <= 4; seed++) {
  const k = pace[frequency];
  // Left running all day and night for six weeks.
  const {shown, happened} = live([[at(2026,5,2,8), 42*day]], {frequency, seed});
  const big = happened.filter(({event}) => grand(event));
  const errands = happened.filter(({event}) => event[6] === 'camp');
  assert(closest(happened) >= 8.9*minute*k, `${frequency}: two events ${closest(happened)/minute} minutes apart`);
  assert(closest(big) >= 4.9*hour*k, `${frequency}: spectacles ${closest(big)/day} days apart`);
  assert(repeats(happened, ({event}) => grand(event)) >= 7*day*k);
  assert(repeats(happened, ({event}) => !event[6] && !grand(event)) >= 18*hour*k);
  assert(closest(errands) >= 3.9*hour*k);
  assert(repeats(happened, ({title}) => title === 'Special delivery') >= 3*day*k);
  assert(big.length >= (frequency === 'relaxed' ? 12 : frequency === 'easy' ? 14 : 20), `${frequency}: only ${big.length} spectacles`);
  // Every ordinary story still gets its turn.
  const ordinary = episodes.filter(event => !event[6] && !grand(event));
  assert.equal(new Set(happened.filter(({event}) => ordinary.includes(event)).map(({title}) => title)).size, ordinary.length, `${frequency}: a story never came round`);
  for (const title of calm) assert(shown.some(scene => scene.title === title), title + ' never came round');
  // He sleeps every night.
  const slept = new Set(shown.filter(({title,time}) => title === 'Dead to the world' && night(time)).map(({time}) => Math.floor((time-at(2026,5,2,12))/day)));
  assert(slept.size >= 41, `He slept ${slept.size} nights`);
  if (seed === 1) console.log(frequency.padEnd(8), `${(happened.length/42).toFixed(1)} events a day, spectacles ${big.length} in six weeks, errands ${errands.length}, closest events ${(closest(happened)/minute).toFixed(0)} minutes`);
}

// Off and on, all day, for a month: twelve short visits a day. Restarting must not speed anything up.
for (let seed = 1; seed <= 6; seed++) {
  const {happened, history} = live(hourly(at(2026,5,2),30,12*minute,12), {seed});
  const big = happened.filter(({event}) => grand(event));
  assert(closest(big) >= 4.9*hour && repeats(big) >= 7*day && closest(happened) >= 8.9*minute);
  assert(happened.length >= 30, 'Short visits never see anything');
  assert(Object.keys(history.seen).length > 25 && history.recent.length <= historyLimit);
  if (seed === 1) console.log(`short visits: ${(happened.length/30).toFixed(1)} events a day, ${big.length} spectacles in a month`);
}

// The record from before there were dates: nothing in it may come straight back.
{
  const recent = ['Three skips','Grand delivery','Engine trouble','The holiday lantern','Secret Santa','Crab marching band','A clear head'];
  for (let seed = 1; seed <= 20; seed++) {
    const {happened} = live([[at(2026,12,14,20), 4*day]], {seed, history:{recent, rounds:617}});
    assert(!happened.some(({title,time}) => ['Grand delivery','Engine trouble'].includes(title) ||
      time < at(2026,12,15,10) && ['Three skips','Crab marching band'].includes(title)));
  }
}

// Holidays: a few times a day beforehand, every couple of hours on the day, and gone the day after.
for (let seed = 1; seed <= 5; seed++) {
  const {happened} = live([[at(2026,12,11,6), 18*day]], {seed}), festive = happened.filter(({event}) => event[6] === '12-25');
  const on = d => festive.filter(({time}) => new Date(time).getDate() === d).length;
  for (let d = 13; d < 25; d++) assert(on(d) <= 5, `${on(d)} Christmas scenes on December ${d}`);
  assert(festive.filter(({time}) => time < at(2026,12,25)).length >= 10);
  assert(on(25) >= 6 && on(25) <= 18, `${on(25)} scenes on Christmas Day`);
  assert.equal(on(27) + on(28), 0);
  assert(happened.every(({event,time}) => ![...'0123'].includes(event[6]?.[0]) && event[6] !== 'easter' && event[6] !== 'thanksgiving' || event[6] === holidayAt(new Date(time))?.tag));
  if (seed === 1) console.log(`Christmas: ${festive.length - on(25)} before the day, ${on(25)} on the day`);
}

// Night scenes wait for the dark.
const nightOnly = new Set(['Moonlit sail','Star chart','The belt of Orion','Midnight tea','Bioluminescent tide']);
const late = live([[at(2026,5,2,8), 120*day]], {frequency:'lively', seed:9}).happened.filter(({title}) => nightOnly.has(title));
assert(late.length && late.every(({time}) => night(time)));
assert.equal(new Set(late.map(({title}) => title)).size, nightOnly.size);

// A pool without any quiet in it must still never come up empty.
const small = episodes.slice(0, 3), smallPick = makeDirector(rng(1), () => new Date(2026,0,1), 'wild', small);
for (let i = 0; i < 100; i++) assert(small.includes(smallPick()));
// Not even when the clock ticks every time it is read.
let tick = Date.UTC(2026,0,1);
const tickPick = makeDirector(rng(1), () => new Date(2026,0,1), 'wild', small, {}, undefined, () => true, () => tick++);
for (let i = 0; i < 100; i++) assert(small.includes(tickPick()));
console.log('director pacing checks passed');
