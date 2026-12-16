const { app, BrowserWindow, screen, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const {episodes,historyLimit}=require('./episodes');
const {captureStart,captureCheckpoint,restoreCheckpoint,ticksPerSecond}=require('./scene-checkpoint');
// Keep the existing profile across the product rename.
const profilePath = path.join(app.getPath('appData'), 'driftwood-days');
fs.mkdirSync(profilePath, { recursive: true });
app.setPath('userData', profilePath);
const args = process.argv.slice(1);
const modeIndex = args.findIndex(arg => /^\/[cps](?::|$)/i.test(arg));
const modeArg = args[modeIndex];
const mode = modeArg?.[1].toLowerCase();
const previewArg = mode === 'p' ? (modeArg.includes(':') ? modeArg.split(':')[1] : args[modeIndex + 1]) : undefined;
const embedded = mode === 'p' && previewArg !== undefined && !previewArg.startsWith('-');
const capture = process.env.DRIFTWOOD_CAPTURE;
const soak = mode==='p' && !embedded && process.env.DRIFTWOOD_SOAK==='1';
const recordReview = soak && process.env.DRIFTWOOD_REVIEW_RECORD==='1';
const defaults = { showHud: false, frequency: 'easy', sound: true, volume: 65, ambience: 28 };
const file = () => path.join(app.getPath('userData'), 'settings.json');
const historyFile = path.join(profilePath,'episode-history.json');
const sceneTitles = new Set(episodes.map(episode=>episode[0]));
let primarySaver;
const fullScreenContents = new Set();
function embedPreview(win) {
  const bin = app.isPackaged ? process.resourcesPath : __dirname;
  const handle = win.getNativeWindowHandle().readBigUInt64LE().toString();
  const helper = spawn(path.join(bin, 'windows-preview.exe'), [handle, previewArg], {
    windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
  });
  let attached = false;
  let reply = '';
  const timeout = setTimeout(() => { if (!attached) app.exit(1); }, 5000);
  helper.stdout.on('data', chunk => {
    if (attached) return;
    reply += chunk.toString();
    if (reply.trim() === 'attached' && !win.isDestroyed()) {
      attached = true;
      clearTimeout(timeout);
      win.showInactive();
    }
  });
  helper.once('error', error => { console.error(error); app.exit(1); });
  helper.once('exit', code => { clearTimeout(timeout); app.exit(code ?? 1); });
  app.once('will-quit', () => helper.kill());
  win.once('closed', () => helper.kill());
}
function normalizeSettings(choices) {
  const { showHud, frequency, sound, volume, ambience } = choices ?? {};
  const level = (value, fallback) => Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback;
  return {
    showHud: showHud === true,
    frequency: ['relaxed', 'easy', 'lively', 'wild'].includes(frequency) ? frequency : defaults.frequency,
    sound: sound !== false,
    volume: level(volume, defaults.volume),
    ambience: level(ambience, defaults.ambience),
  };
}
function settings() {
  try { return normalizeSettings(JSON.parse(fs.readFileSync(file(), 'utf8'))); }
  catch { return defaults; }
}
ipcMain.handle('settings', settings);
ipcMain.handle('painting', () => fs.promises.readFile(path.join(__dirname,'assets/island-no-palm.png')));
ipcMain.handle('episode-history', event => {
  if(!fullScreenContents.has(event.sender.id)) return {};
  try {
    const history=JSON.parse(fs.readFileSync(historyFile,'utf8')) ?? {};
    return {...history,seen:normalizeSeen(history.seen),world:normalizeWorld(history.world)};
  }
  catch { return {}; }
});
// Only plain facts about the island are kept, and only in the shape we expect.
function normalizeWorld(world) {
  if(!world || typeof world!=='object') return undefined;
  // The same list as nightKinds in nightfall.js, which this process does not load.
  const nightLightKinds=['sticks','matches','gas','lantern','battery','jar','disco','moon','plankton'];
  const moment=(value,days)=>Number.isFinite(value) && value>0 ? Math.floor(Math.min(value,Date.now()+days*864e5)) : 0;
  const count=(value,most)=>Number.isSafeInteger(value) && value>=0 ? Math.min(value,most) : 0;
  return {
    round:count(world.round,1e9),fish:count(world.fish,12),tablet:count(world.tablet,2),drops:count(world.drops,1e6),
    treasure:world.treasure==='gone' ? 'gone' : Number.isSafeInteger(world.treasure) && world.treasure>=0 ? world.treasure : null,
    vanity:world.vanity===true,trunk:world.trunk===true,
    finds:names(world.finds ?? ['shells','coconuts'],40),worn:names(world.worn,20),party:world.party===true,
    // A clock that was wrong for a while must not put the next one off for years.
    nextFind:moment(world.nextFind,10),
    nextCostume:moment(world.nextCostume,13),
    hut:count(world.hut,10),nextHut:moment(world.nextHut,15),
    nightLight:world.nightLight && nightLightKinds.includes(world.nightLight.kind) &&
      Number.isSafeInteger(world.nightLight.at) && world.nightLight.at>0 ?
      {kind:world.nightLight.kind,at:Math.min(world.nightLight.at,Date.now()),lit:world.nightLight.lit===true,
        held:world.nightLight.held===true,own:world.nightLight.own===true,
        ...(world.nightLight.kind==='disco' ? {lift:Number.isFinite(world.nightLight.lift) ? Math.max(0,Math.min(1,world.nightLight.lift)) : 0} : {})} : null,
    lastNightMethod:nightLightKinds.includes(world.lastNightMethod) ? world.lastNightMethod : null,
    nextDisco:moment(world.nextDisco,31),
    drawing:plainName(world.drawing?.kind) && Number.isFinite(world.drawing.at) ? {kind:world.drawing.kind,at:Math.min(world.drawing.at,Date.now())} : null,
    left:things(world.left),scene:normalizeScene(world.scene),
  };
}
// When each scene was last shown, so that nothing comes round again too soon.
const normalizeSeen=seen=>Object.fromEntries(Object.entries(seen && typeof seen==='object' ? seen : {})
  .filter(([title,at])=>sceneTitles.has(title) && Number.isFinite(at) && at>0).map(([title,at])=>[title,Math.floor(Math.min(at,Date.now()))]));
const plainName=value=>typeof value==='string' && /^[a-z-]{1,24}$/.test(value);
const names=(list,most)=>Array.isArray(list) ? [...new Set(list.filter(plainName))].slice(0,most) : [];
const things=list=>Array.isArray(list) ? list.filter(thing=>plainName(thing?.p) && [thing.x,thing.y,thing.s,thing.a].every(Number.isFinite))
  .slice(0,16).map(({p,x,y,s,a})=>({p,x,y,s,a})) : [];
function normalizeScene(scene) {
  if(!scene || !sceneTitles.has(scene.title) || !Number.isSafeInteger(scene.seed) || !Array.isArray(scene.from) ||
    scene.from.length!==3 || ![scene.elapsed,scene.x,scene.y,scene.at,...scene.from].every(Number.isFinite)) return null;
  const {title,elapsed,x,y,at,seed,from}=scene;
  if(elapsed<0 || elapsed>7200 || [x,from[0]].some(v=>v<60 || v>900) || [y,from[1]].some(v=>v<320 || v>400)) return null;
  const {scene:_,left:__,...before}=normalizeWorld({...scene.before,scene:null}) ?? {};
  const saved={title,elapsed,x,y,at,seed,from,before};
  const restored=restoreCheckpoint(scene), start=restored?.start;
  if(!start || start.title!==title || start.seed!==seed || at<start.startedAt ||
    !Number.isFinite(start.startedAt) || ![1,.765,.6,.35].includes(start.pace) ||
    !Number.isFinite(start.darkness) || start.darkness<0 || start.darkness>1 ||
    scene.tick>7200*ticksPerSecond) return saved;
  const {scene:discard, left:discardLeft,...startingWorld}=normalizeWorld({...start.before,scene:null});
  return {...saved,...captureCheckpoint(captureStart({...start,from,before:startingWorld,
    skyHour:Number.isFinite(start.skyHour) && start.skyHour>=0 && start.skyHour<24 ? start.skyHour : undefined,
    rain:Number.isFinite(start.rain) ? Math.max(0,Math.min(1,start.rain)) : undefined,
    moon:Number.isFinite(start.moon) ? Math.max(0,Math.min(1,start.moon)) : undefined,
    startingLeftovers:things(start.startingLeftovers)}),{
    tick:scene.tick,savedAt:at,position:[x,y],currentLeftovers:things(scene.currentLeftovers),
  })};
}
ipcMain.handle('save-episode-history', (event, history) => {
  if(event.sender.id!==primarySaver || !Array.isArray(history?.recent) ||
    history.recent.length>historyLimit || !Number.isSafeInteger(history.rounds) ||
    history.rounds<history.recent.length || history.recent.some(title=>!sceneTitles.has(title))) return;
  const pending=`${historyFile}.${process.pid}.tmp`;
  fs.writeFileSync(pending,JSON.stringify({rounds:history.rounds,recent:history.recent,seen:normalizeSeen(history.seen),world:normalizeWorld(history.world)}));
  fs.renameSync(pending,historyFile);
});
ipcMain.handle('save', (_, choices) => {
  const saved = normalizeSettings(choices);
  const destination = file();
  const pending = `${destination}.${process.pid}.tmp`;
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(pending, JSON.stringify(saved));
  fs.renameSync(pending, destination);
  return saved;
});
ipcMain.on('saver-pointer-down', event => {
  if (fullScreenContents.has(event.sender.id)) app.quit();
});
app.whenReady().then(async () => {
  if (embedded && !/^\d+$/.test(previewArg)) { app.exit(2); return; }
  const small = mode === 'c' || mode === 'p' || Boolean(capture);
  const origin = screen.getCursorScreenPoint();
  for (const display of small ? [screen.getPrimaryDisplay()] : screen.getAllDisplays()) {
    const win = new BrowserWindow({
      ...(small ? { width: recordReview ? 800 : capture ? 960 : 640,
        height: recordReview ? 450 : capture ? 540 : 480, useContentSize: true } : display.bounds),
      frame: small && !capture && !embedded, fullscreen: !small, alwaysOnTop: !small,
      show: !capture && !embedded && !soak, focusable: !embedded && !soak, skipTaskbar: embedded || soak,
      backgroundColor: '#153b51',
      webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false, offscreen: soak,
        autoplayPolicy: 'no-user-gesture-required' },
    });
    win.removeMenu();
    if(soak) {
      win.webContents.setFrameRate(30);
      win.webContents.setAudioMuted(true);
    }
    if (!small) {
      const contentsId = win.webContents.id;
      fullScreenContents.add(contentsId);
      if(display.id===screen.getPrimaryDisplay().id) primarySaver=contentsId;
      win.webContents.once('destroyed', () => fullScreenContents.delete(contentsId));
    }
    win.webContents.on('before-input-event', (_, input) => {
      if (input.type === 'keyDown' && (!small || input.key === 'Escape')) app.quit();
    });
    const inspect = capture && process.env.DRIFTWOOD_EPISODE;
    const motionTest = mode === 'p' && process.env.DRIFTWOOD_MOTION_TEST;
    const query = { sound: !embedded && display.id===screen.getPrimaryDisplay().id ? '1' : '0' };
    if(!small) query.continue=win.webContents.id===primarySaver ? '1' : 'look';
    if(soak) query.soak='1';
    if (motionTest) {
      query.inspect = motionTest;
      query.live = '1';
      if (process.env.DRIFTWOOD_TEST_HOUR) query.hour = process.env.DRIFTWOOD_TEST_HOUR;
      if (process.env.DRIFTWOOD_TEST_WEATHER) query.weather = process.env.DRIFTWOOD_TEST_WEATHER;
      if (process.env.DRIFTWOOD_TEST_DATE) query.date = process.env.DRIFTWOOD_TEST_DATE;
      if (process.env.DRIFTWOOD_TEST_LUNAR) query.lunar = process.env.DRIFTWOOD_TEST_LUNAR;
      if (process.env.DRIFTWOOD_SCENE_AUDIT === '1') {
        query.audit = '1';
        query.sound = recordReview ? '1' : '0';
      }
    } else if (inspect) query.inspect = inspect;
    await win.loadFile(path.join(__dirname, mode === 'c' ? 'settings.html' : 'island.html'), { query });
    if (embedded) embedPreview(win);
    if (capture) {
      const report = await win.webContents.executeJavaScript(`new Promise(resolve => {
        const frames = [];
        function sample(t) {
          frames.push(t);
          if (frames.length < 100) return requestAnimationFrame(sample);
          const deltas = frames.slice(1).map((v,i) => v-frames[i]).sort((a,b) => a-b);
          resolve({ episode: document.querySelector('output')?.textContent,
            medianMs: deltas[49], p95Ms: deltas[94] });
        }
        requestAnimationFrame(sample);
      })`);
      if (!report.episode) throw new Error('No episode rendered');
      const screenshot = await win.webContents.capturePage();
      fs.writeFileSync(capture, screenshot.toPNG());
      fs.writeFileSync(capture+'.json', JSON.stringify(report));
      app.quit();
    }
  }
  if (!small) {
    const poll = setInterval(() => {
      const point = screen.getCursorScreenPoint();
      if (Math.hypot(point.x - origin.x, point.y - origin.y) > 8) app.quit();
    }, 150);
    poll.unref();
  }
}).catch(error => { console.error(error); app.exit(1); });
app.on('window-all-closed', () => app.quit());
