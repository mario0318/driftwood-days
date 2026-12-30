const { app, BrowserWindow, screen, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
// Keep the existing profile across the product rename.
const profilePath = path.join(app.getPath('appData'), 'driftwood-days');
fs.mkdirSync(profilePath, { recursive: true });
app.setPath('userData', profilePath);
const args = process.argv.slice(1);
// Linux and other hosts without the Windows screensaver switches use --run and --settings.
const longMode = args.find(arg => arg === '--run' || arg === '--settings');
const modeIndex = args.findIndex(arg => /^\/[cps](?::|$)/i.test(arg));
const modeArg = args[modeIndex];
const mode = longMode === '--run' ? 's' : longMode === '--settings' ? 'c' : modeArg?.[1].toLowerCase();
const previewArg = mode === 'p' ? (modeArg.includes(':') ? modeArg.split(':')[1] : args[modeIndex + 1]) : undefined;
const embedded = mode === 'p' && previewArg !== undefined && !previewArg.startsWith('-');
const capture = process.env.DRIFTWOOD_CAPTURE;
const soak = mode==='p' && !embedded && process.env.DRIFTWOOD_SOAK==='1';
const recordReview = soak && process.env.DRIFTWOOD_REVIEW_RECORD==='1';
const file = () => path.join(app.getPath('userData'), 'settings.json');
const historyFile = path.join(profilePath,'episode-history.json');
let primarySaver;
const fullScreenContents = new Set();
// Turning the sound or the screen up or down is not coming back to the computer. Some laptops send a key without a name for it.
const quietKeys = new Set(['AudioVolumeUp', 'AudioVolumeDown', 'AudioVolumeMute', 'BrightnessUp', 'BrightnessDown']);
const staysOpen = ({ key, code }) => quietKeys.has(key) || quietKeys.has(code) || (key === 'Unidentified' && !code);

const readText = target => {
  try { return fs.readFileSync(target, 'utf8'); }
  catch { return ''; }
};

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
ipcMain.handle('settings', () => readText(file()));
ipcMain.handle('painting', (_, name) => fs.promises.readFile(path.join(__dirname, name === 'palm' ? 'assets/palm.png' : 'assets/island-no-palm.png')));

ipcMain.handle('episode-history', event => {
  if (!fullScreenContents.has(event.sender.id)) return '';
  return readText(historyFile);
});

ipcMain.handle('save-episode-history', (event, history) => {
  if (event.sender.id !== primarySaver) return;
  const pending = `${historyFile}.${process.pid}.tmp`;
  fs.writeFileSync(pending, JSON.stringify(history ?? {}));
  fs.renameSync(pending, historyFile);
});

ipcMain.handle('save', (_, choices) => {
  const destination = file();
  const pending = `${destination}.${process.pid}.tmp`;
  const value = choices ?? {};
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(pending, JSON.stringify(value));
  fs.renameSync(pending, destination);
  return value;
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
      if (input.type === 'keyDown' && (small ? input.key === 'Escape' : !staysOpen(input))) app.quit();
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
    // Off Windows the first reading can be made up until the fullscreen window is under the cursor
    // (Wayland, WSLg), so the starting point is taken a moment later there.
    let start = process.platform === 'win32' ? origin : null;
    const settled = Date.now() + 1500;
    const poll = setInterval(() => {
      const point = screen.getCursorScreenPoint();
      if (!start) {
        if (Date.now() >= settled) start = point;
        return;
      }
      if (Math.hypot(point.x - start.x, point.y - start.y) > 8) app.quit();
    }, 150);
    poll.unref();
  }
}).catch(error => { console.error(error); app.exit(1); });
app.on('window-all-closed', () => app.quit());
