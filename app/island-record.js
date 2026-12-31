'use strict';

const islandRecord = (() => {
  const defaults = { showHud: false, frequency: 'easy', sound: true, volume: 65, ambience: 28, reducedGraphics: false, shadows: true };
  let deps;

  function dependencies() {
    if (!deps) {
      const ep = typeof episodes !== 'undefined'
        ? { episodes, historyLimit: typeof historyLimit !== 'undefined' ? historyLimit : 64 }
        : require('./episodes');
      const checkpoint = typeof sceneCheckpoint !== 'undefined'
        ? sceneCheckpoint
        : require('./scene-checkpoint');
      deps = {
        episodes: ep.episodes,
        historyLimit: ep.historyLimit,
        sceneTitles: new Set(ep.episodes.map(episode => episode[0])),
        sceneCheckpoint: checkpoint,
      };
    }
    return deps;
  }

  function parse(value) {
    if (typeof value !== 'string') return value;
    const text = value.trim();
    if (!text) return undefined;
    try { return JSON.parse(text); } catch { return undefined; }
  }

  function normalizeSettings(choices) {
    const { showHud, frequency, sound, volume, ambience, reducedGraphics, shadows } = choices ?? {};
    const level = (value, fallback) => Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;
    return {
      showHud: showHud === true,
      frequency: ['relaxed', 'easy', 'lively', 'wild'].includes(frequency) ? frequency : defaults.frequency,
      sound: sound !== false,
      volume: level(volume, defaults.volume),
      ambience: level(ambience, defaults.ambience),
      reducedGraphics: reducedGraphics === true,
      shadows: shadows !== false,
    };
  }

  function settings(value) {
    return normalizeSettings(parse(value));
  }

  function normalizeSeen(seen) {
    const { sceneTitles } = dependencies();
    return Object.fromEntries(Object.entries(seen && typeof seen === 'object' ? seen : {})
      .filter(([title, at]) => sceneTitles.has(title) && Number.isFinite(at) && at > 0)
      .map(([title, at]) => [title, Math.floor(Math.min(at, Date.now()))]));
  }

  const plainName = value => typeof value === 'string' && /^[a-z-]{1,24}$/.test(value);
  const names = (list, most) => Array.isArray(list)
    ? [...new Set(list.filter(plainName))].slice(0, most)
    : [];
  const things = list => Array.isArray(list)
    ? list.filter(thing => plainName(thing?.p) && [thing.x, thing.y, thing.s, thing.a].every(Number.isFinite))
      .slice(0, 16).map(({ p, x, y, s, a }) => ({ p, x, y, s, a }))
    : [];

  function normalizeWorld(world) {
    if (!world || typeof world !== 'object') return undefined;
    const nightLightKinds = ['sticks', 'matches', 'gas', 'lantern', 'battery', 'jar', 'disco', 'moon', 'plankton'];
    const chestEnds = ['breaks', 'saucer', 'gulls', 'tentacles'];
    const moment = (value, days) => Number.isFinite(value) && value > 0
      ? Math.floor(Math.min(value, Date.now() + days * 864e5))
      : 0;
    const count = (value, most) => Number.isSafeInteger(value) && value >= 0
      ? Math.min(value, most)
      : 0;
    return {
      round: count(world.round, 1e9),
      fish: count(world.fish, 12),
      tablet: count(world.tablet, 2),
      drops: count(world.drops, 1e6),
      treasure: world.treasure === 'gone'
        ? 'gone'
        : Number.isSafeInteger(world.treasure) && world.treasure >= 0 ? world.treasure : null,
      vanity: world.vanity === true,
      trunk: world.trunk === true,
      finds: names(world.finds ?? ['shells', 'coconuts'], 40),
      worn: names(world.worn, 20),
      party: world.party === true,
      nextFind: moment(world.nextFind, 4),
      nextCostume: moment(world.nextCostume, 4),
      chest: world.chest && chestEnds.includes(world.chest.end) && [world.chest.x, world.chest.y, world.chest.at, world.chest.until].every(Number.isFinite)
        ? {
          // Until 0.9.23 one also stood on the way to the palm.
          x: Math.max(470, Math.min(720, world.chest.x)), y: Math.max(345, Math.min(380, world.chest.y)),
          at: Math.floor(Math.min(world.chest.at, Date.now())), until: moment(world.chest.until, 4), end: world.chest.end,
        }
        : null,
      lastChest: world.lastChest && chestEnds.includes(world.lastChest.end) && Number.isFinite(world.lastChest.x)
        ? { x: world.lastChest.x, end: world.lastChest.end }
        : null,
      nextChest: moment(world.nextChest, 5),
      hut: count(world.hut, 10),
      nextHut: moment(world.nextHut, 2),
      nextNap: moment(world.nextNap, 1),
      dreamt: names(world.dreamt, 3),
      storm: moment(world.storm * 1000, 0) / 1000,
      nightLight: world.nightLight && nightLightKinds.includes(world.nightLight.kind) &&
        Number.isSafeInteger(world.nightLight.at) && world.nightLight.at > 0
        ? {
          kind: world.nightLight.kind,
          at: Math.min(world.nightLight.at, Date.now()),
          lit: world.nightLight.lit === true,
          held: world.nightLight.held === true,
          own: world.nightLight.own === true,
          ...(world.nightLight.drowned === true ? { drowned: true } : {}),
          // Where on the sand it stands. A light saved before they moved about stays in the old place.
          ...(Number.isFinite(world.nightLight.x) && Number.isFinite(world.nightLight.y)
            ? { x: Math.max(330, Math.min(640, world.nightLight.x)), y: Math.max(370, Math.min(392, world.nightLight.y)) }
            : {}),
          ...(world.nightLight.kind === 'disco'
            ? { lift: Number.isFinite(world.nightLight.lift) ? Math.max(0, Math.min(1, world.nightLight.lift)) : 0 }
            : {}),
        }
        : null,
      lastNightMethod: nightLightKinds.includes(world.lastNightMethod) ? world.lastNightMethod : null,
      lastNightSpot: count(world.lastNightSpot, 960),
      nextDisco: moment(world.nextDisco, 7),
      drawing: plainName(world.drawing?.kind) && Number.isFinite(world.drawing.at)
        ? { kind: world.drawing.kind, at: Math.min(world.drawing.at, Date.now()) }
        : null,
      left: things(world.left),
      scene: normalizeScene(world.scene),
    };
  }

  function normalizeScene(scene) {
    const { sceneTitles, sceneCheckpoint } = dependencies();
    if (!scene || !sceneTitles.has(scene.title) || !Number.isSafeInteger(scene.seed) || !Array.isArray(scene.from) ||
      scene.from.length !== 3 || ![scene.elapsed, scene.x, scene.y, scene.at, ...scene.from].every(Number.isFinite)) return null;
    const { title, elapsed, x, y, at, seed, from } = scene;
    if (elapsed < 0 || elapsed > 7200 || [x, from[0]].some(v => v < 60 || v > 900) || [y, from[1]].some(v => v < 320 || v > 400)) return null;
    const { scene: _, left: __, ...before } = normalizeWorld({ ...scene.before, scene: null }) ?? {};
    const saved = { title, elapsed, x, y, at, seed, from, before };
    const restored = sceneCheckpoint.restoreCheckpoint(scene), start = restored?.start;
    if (!start || start.title !== title || start.seed !== seed || at < start.startedAt ||
      !Number.isFinite(start.startedAt) || ![1, .765, .6, .35].includes(start.pace) ||
      !Number.isFinite(start.darkness) || start.darkness < 0 || start.darkness > 1 ||
      scene.tick > 7200 * sceneCheckpoint.ticksPerSecond) return saved;
    const { scene: discard, left: discardLeft, ...startingWorld } = normalizeWorld({ ...start.before, scene: null });
    return {
      ...saved,
      ...sceneCheckpoint.captureCheckpoint(sceneCheckpoint.captureStart({
        ...start,
        from,
        before: startingWorld,
        skyHour: Number.isFinite(start.skyHour) && start.skyHour >= 0 && start.skyHour < 24 ? start.skyHour : undefined,
        rain: Number.isFinite(start.rain) ? Math.max(0, Math.min(1, start.rain)) : undefined,
        moon: Number.isFinite(start.moon) ? Math.max(0, Math.min(1, start.moon)) : undefined,
        palmRoute: start.palmRoute===2 ? 2 : undefined,
        startingLeftovers: things(start.startingLeftovers),
      }), {
        tick: scene.tick,
        savedAt: at,
        position: [x, y],
        currentLeftovers: things(scene.currentLeftovers),
      }),
    };
  }

  function history(value) {
    const raw = parse(value);
    if (!raw || typeof raw !== 'object') return {};
    return { ...raw, seen: normalizeSeen(raw.seen), world: normalizeWorld(raw.world) };
  }

  function historyForSave(value) {
    const raw = parse(value);
    const { historyLimit, sceneTitles } = dependencies();
    if (!raw || !Array.isArray(raw.recent) || raw.recent.length > historyLimit ||
      !Number.isSafeInteger(raw.rounds) || raw.rounds < raw.recent.length ||
      raw.recent.some(title => !sceneTitles.has(title))) return null;
    return {
      rounds: raw.rounds,
      recent: raw.recent,
      seen: normalizeSeen(raw.seen),
      world: normalizeWorld(raw.world),
    };
  }

  return {
    defaults,
    settings,
    normalizeSettings,
    normalizeSeen,
    normalizeWorld,
    normalizeScene,
    history,
    historyForSave,
  };
})();

if (typeof module !== 'undefined') module.exports = islandRecord;
