'use strict';

const sceneCheckpoint = (() => {
  const version = 1;
  const ticksPerSecond = 60;
  const copy = value => JSON.parse(JSON.stringify(value));
  const tickAt = seconds => Math.floor(seconds*ticksPerSecond+1e-7);

  function captureStart({title, seed, pace, darkness, skyHour, rain, skyTime, storm, moon, palmRoute, startedAt, from, before, startingLeftovers}) {
    return copy({version, title, seed, pace, darkness, skyHour, rain, skyTime, storm, moon, palmRoute, startedAt, from, before, startingLeftovers});
  }

  function captureCheckpoint(start, {tick, savedAt, position, currentLeftovers}) {
    return copy({start, tick, savedAt, position, currentLeftovers});
  }

  function restoreCheckpoint(checkpoint) {
    if (checkpoint?.start?.version !== version ||
        !Number.isSafeInteger(checkpoint.tick) || checkpoint.tick < 0) return null;
    return {
      start: copy(checkpoint.start),
      elapsed: checkpoint.tick / ticksPerSecond,
      sceneDate: checkpoint.start.startedAt + checkpoint.tick * 1000 / ticksPerSecond,
    };
  }

  function resumeScene(saved, now, scripted) {
    if (!saved || now-saved.at >= 3*3600000) return null;
    if (!scripted) return saved;
    // Older scripted saves lack the original pace, lighting and leftovers.
    const restored=restoreCheckpoint(saved);
    return restored ? {...saved,...restored} : null;
  }

  function resumeWorld(world, now, scripted) {
    const resume=resumeScene(world.scene,now,scripted);
    return {
      resume,
      world:resume ? {...world,...(resume.start?.before ?? resume.before)} : world,
      leftovers:world.left ?? [],
    };
  }

  function sceneRandom(seed) {
    let state = seed >>> 0;
    let rolls = 0;
    const random = () => {
      state = (state + 0x6d2b79f5) >>> 0;
      rolls++;
      let value = Math.imul(state ^ state >>> 15, 1 | state);
      value = (value + Math.imul(value ^ value >>> 7, 61 | value)) ^ value;
      return ((value ^ value >>> 14) >>> 0) / 2 ** 32;
    };
    return {random, snapshot: () => ({state, rolls})};
  }

  return {captureStart, captureCheckpoint, restoreCheckpoint, resumeScene, resumeWorld, sceneRandom, ticksPerSecond, tickAt};
})();

if (typeof module !== 'undefined') module.exports = sceneCheckpoint;
