const {
  app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, globalShortcut,
} = require('electron');
const path = require('path');
const fs = require('fs');
const glass = require('./glass');

// ---------- persistent state ----------
// Same folder whether run from source or installed, so your list carries over
// and the single-instance lock is shared (never two notes at once).
const DATA_DIR = process.env.MOCHI_DATA_DIR || path.join(app.getPath('appData'), 'mochi-todo');
const DATA_FILE = path.join(DATA_DIR, 'mochi-data.json');
app.setPath('userData', DATA_DIR);

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}
const DEFAULTS = {
  title: 'Today ✨',
  tasks: [
    { id: 't1', text: 'Drink a glass of water 💧', done: false },
    { id: 't2', text: 'Do one tiny thing I’ve been avoiding', done: false },
    { id: 't3', text: 'Tick everything off and watch what happens ✨', done: false },
  ],
  theme: 'dark',
  mode: 'top', // 'top' = always on top, 'desktop' = sits behind your windows
  bounds: null,
  buddy: { on: true, every: 10 }, // minutes between Mochi's visits
  greeted: false,
};

function loadState() {
  try {
    const saved = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    return { ...DEFAULTS, ...saved, buddy: { ...DEFAULTS.buddy, ...(saved.buddy || {}) } };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULTS));
  }
}

let state = loadState();
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 250);
}
function flushSave() {
  clearTimeout(saveTimer);
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    console.error('save failed', err);
  }
}

// ---------- themes: acrylic tint per theme ----------
const TINTS = {
  dark: [14, 14, 16, 110],
  graphite: [12, 12, 14, 185],
  light: [246, 246, 248, 70],
};

let note, buddy, confetti, tray;
let quitting = false;
let blurOk = false;
const stats = { total: 0, done: 0, lastDoneAt: Date.now() };

const webPrefs = {
  preload: path.join(__dirname, 'preload.js'),
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
};

// ---------- the sticky note ----------
function defaultBounds() {
  const wa = screen.getPrimaryDisplay().workArea;
  return { width: 330, height: 450, x: wa.x + wa.width - 330 - 48, y: wa.y + 64 };
}

function boundsVisible(b) {
  return screen.getAllDisplays().some(({ workArea: w }) =>
    b.x < w.x + w.width - 60 && b.x + b.width > w.x + 60 && b.y >= w.y - 10 && b.y < w.y + w.height - 60);
}

function createNote() {
  const b = state.bounds && boundsVisible(state.bounds) ? state.bounds : defaultBounds();
  note = new BrowserWindow({
    ...b,
    minWidth: 260,
    minHeight: 230,
    frame: false,
    transparent: true,
    resizable: true,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    show: false,
    title: 'Mochi Todo',
    backgroundColor: '#00000000',
    webPreferences: webPrefs,
  });
  note.loadFile('note.html');
  note.once('ready-to-show', () => {
    applyGlass();
    applyMode();
    note.show();
  });
  note.on('show', applyGlass);

  let boundsTimer;
  const rememberBounds = () => {
    clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => {
      if (!note.isDestroyed()) { state.bounds = note.getBounds(); save(); }
    }, 300);
  };
  note.on('move', rememberBounds);
  note.on('resize', rememberBounds);

  // In desktop mode, drop behind every other window as soon as you click away.
  note.on('blur', () => { if (state.mode === 'desktop') glass.sendToBottom(note); });

  note.on('close', (e) => {
    if (!quitting) { e.preventDefault(); note.hide(); }
  });
}

function applyGlass() {
  if (!note || note.isDestroyed()) return;
  blurOk = glass.applyAcrylic(note, TINTS[state.theme] || TINTS.dark);
  note.webContents.send('glass', blurOk);
}

function applyMode() {
  if (!note || note.isDestroyed()) return;
  const onTop = state.mode === 'top';
  note.setAlwaysOnTop(onTop, 'floating');
  if (!onTop && !note.isFocused()) glass.sendToBottom(note);
  note.webContents.send('mode', state.mode);
  refreshTray();
}

function setMode(mode) {
  state.mode = mode;
  save();
  applyMode();
}

function showNote() {
  if (!note) return;
  note.show();
  note.focus();
}

// ---------- Mochi, the walking buddy ----------
const STRIP_H = 340;

function placeBuddy() {
  if (!buddy || buddy.isDestroyed()) return;
  const wa = screen.getPrimaryDisplay().workArea;
  buddy.setBounds({ x: wa.x, y: wa.y + wa.height - STRIP_H, width: wa.width, height: STRIP_H });
}

function createBuddy() {
  buddy = new BrowserWindow({
    width: 800, height: STRIP_H,
    frame: false, transparent: true, resizable: false, movable: false,
    minimizable: false, maximizable: false, fullscreenable: false,
    focusable: false, skipTaskbar: true, hasShadow: false, show: false,
    backgroundColor: '#00000000',
    webPreferences: webPrefs,
  });
  placeBuddy();
  buddy.setAlwaysOnTop(true, 'pop-up-menu');
  buddy.setIgnoreMouseEvents(true, { forward: true });
  buddy.loadFile('buddy.html');
}

let buddyBusy = false;
let lastVisit = 0;

function visit(kind) {
  if (!buddy || buddy.isDestroyed()) return;
  if (!state.buddy.on && kind !== 'celebrate' && kind !== 'summon') return;
  if (buddyBusy && kind !== 'celebrate') return;
  buddyBusy = true;
  lastVisit = Date.now();
  placeBuddy();
  buddy.showInactive();
  buddy.setAlwaysOnTop(true, 'pop-up-menu');
  buddy.webContents.send('visit', { kind, stats: { ...stats }, firstTime: !state.greeted, dark: state.theme !== 'light' });
  if (!state.greeted) { state.greeted = true; save(); }
}

let visitTimer;
let nextVisitAt = null;
function scheduleVisits() {
  clearTimeout(visitTimer);
  nextVisitAt = null;
  if (state.buddy.on) {
    const ms = state.buddy.every * 60 * 1000;
    nextVisitAt = Date.now() + ms;
    visitTimer = setTimeout(() => { visit('idle'); scheduleVisits(); }, ms);
  }
  sendBuddySettings();
}

function buddySettings() {
  return { on: state.buddy.on, every: state.buddy.every, nextAt: nextVisitAt };
}
function sendBuddySettings() {
  if (note && !note.isDestroyed()) note.webContents.send('buddy-settings', buddySettings());
}

/** Change Mochi's visit settings from the note or the tray. */
function setBuddy(patch) {
  const every = Math.round(Number(patch.every ?? state.buddy.every));
  state.buddy = {
    on: patch.on ?? state.buddy.on,
    every: Math.max(1, Math.min(240, Number.isFinite(every) ? every : 10)),
  };
  save();
  // switched off while Mochi is out walking: send them home right away
  if (!state.buddy.on && buddyBusy && buddy && !buddy.isDestroyed()) buddy.webContents.send('dismiss');
  scheduleVisits();
  refreshTray();
}

// ---------- full-screen confetti ----------
function celebrate() {
  const d = screen.getDisplayMatching(note.getBounds());
  if (confetti && !confetti.isDestroyed()) confetti.destroy();
  confetti = new BrowserWindow({
    ...d.bounds,
    frame: false, transparent: true, resizable: false, movable: false,
    focusable: false, skipTaskbar: true, hasShadow: false, show: false,
    backgroundColor: '#00000000',
    webPreferences: webPrefs,
  });
  confetti.setIgnoreMouseEvents(true);
  confetti.setAlwaysOnTop(true, 'screen-saver');
  const nb = note.getBounds();
  const origin = { x: nb.x - d.bounds.x + nb.width / 2, y: nb.y - d.bounds.y + 60 };
  confetti.loadFile('confetti.html', { query: { x: String(origin.x), y: String(origin.y) } });
  confetti.once('ready-to-show', () => confetti.showInactive());
  setTimeout(() => visit('celebrate'), 700);
}

// ---------- tray ----------
function makeIcon(size = 32) {
  // pastel gradient circle with a white check, drawn pixel by pixel
  const buf = Buffer.alloc(size * size * 4);
  const c = size / 2, r = size / 2 - 1;
  const segDist = (px, py, ax, ay, bx, by) => {
    const vx = bx - ax, vy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5, py = y + 0.5;
      const d = Math.hypot(px - c, py - c);
      const a = Math.max(0, Math.min(1, r - d + 0.5));
      const t = (px + py) / (2 * size);
      let R = 255, G = Math.round(122 + 60 * t), B = Math.round(162 - 60 * t);
      const s = size / 32;
      const chk = Math.min(segDist(px, py, 9 * s, 16.5 * s, 14 * s, 21.5 * s), segDist(px, py, 14 * s, 21.5 * s, 23 * s, 11 * s));
      const w = Math.max(0, Math.min(1, 2.2 * s - chk + 0.5));
      R = Math.round(R * (1 - w) + 255 * w); G = Math.round(G * (1 - w) + 255 * w); B = Math.round(B * (1 - w) + 255 * w);
      const i = (y * size + x) * 4;
      buf[i] = Math.round(B * a); buf[i + 1] = Math.round(G * a); buf[i + 2] = Math.round(R * a); buf[i + 3] = Math.round(255 * a);
    }
  }
  return nativeImage.createFromBitmap(buf, { width: size, height: size });
}

function loginArgs() {
  return app.isPackaged ? [] : [path.resolve(__dirname)];
}

function refreshTray() {
  if (!tray) return;
  const startup = app.getLoginItemSettings({ path: process.execPath, args: loginArgs() }).openAtLogin;
  const label = (m) => (m >= 60 && m % 60 === 0 ? `Every ${m / 60} h` : `Every ${m} min`);
  const every = (m) => ({
    label: label(m), type: 'radio', checked: state.buddy.on && state.buddy.every === m,
    click: () => setBuddy({ on: true, every: m }),
  });
  const presets = [5, 10, 15, 30, 60, 120];
  const custom = presets.includes(state.buddy.every) ? [] : [every(state.buddy.every)];
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show note        Ctrl+Alt+N', click: showNote },
    { label: 'Call Mochi         Ctrl+Alt+M', click: () => visit('summon') },
    { type: 'separator' },
    { label: '📌 Pinned on top', type: 'radio', checked: state.mode === 'top', click: () => setMode('top') },
    { label: '🖥 Sit on desktop', type: 'radio', checked: state.mode === 'desktop', click: () => setMode('desktop') },
    { type: 'separator' },
    {
      label: 'Mochi visits',
      submenu: [
        ...presets.map(every), ...custom,
        { type: 'separator' },
        {
          label: 'Off (only celebrates)', type: 'radio', checked: !state.buddy.on,
          click: () => setBuddy({ on: false }),
        },
      ],
    },
    {
      label: 'Start with Windows', type: 'checkbox', checked: startup,
      click: (item) => {
        app.setLoginItemSettings({ openAtLogin: item.checked, path: process.execPath, args: loginArgs() });
        refreshTray();
      },
    },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } },
  ]));
}

function trayIcon() {
  const img = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png'));
  return img.isEmpty() ? makeIcon(32) : img.resize({ width: 32, height: 32, quality: 'best' });
}

function createTray() {
  tray = new Tray(trayIcon());
  tray.setToolTip('Mochi Todo');
  tray.on('click', showNote);
  refreshTray();
}

// ---------- IPC ----------
ipcMain.handle('state:get', () => ({ ...state, blurOk, buddySettings: buddySettings() }));
ipcMain.on('buddy:settings', (_e, patch) => setBuddy(patch || {}));
ipcMain.on('buddy:summon', () => visit('summon'));

ipcMain.on('state:save', (_e, patch) => {
  const themeChanged = patch.theme && patch.theme !== state.theme;
  Object.assign(state, patch);
  save();
  if (themeChanged) applyGlass();
});

ipcMain.on('mode:toggle', () => setMode(state.mode === 'top' ? 'desktop' : 'top'));
ipcMain.on('note:hide', () => note && note.hide());
ipcMain.on('note:resize', (_e, { w, h }) => {
  if (!note || note.isDestroyed()) return;
  const [minW, minH] = note.getMinimumSize();
  note.setSize(Math.max(minW, Math.min(1200, w)), Math.max(minH, Math.min(1400, h)));
});

let lastProgressVisit = 0;
ipcMain.on('stats', (_e, s) => { stats.total = s.total; stats.done = s.done; });
ipcMain.on('task-done', () => {
  stats.lastDoneAt = Date.now();
  // occasionally pop by to cheer progress (not every single tick)
  if (Date.now() - lastProgressVisit > 90 * 1000 && Date.now() - lastVisit > 30 * 1000) {
    lastProgressVisit = Date.now();
    setTimeout(() => visit('progress'), 600);
  }
});
ipcMain.on('celebrate', celebrate);

ipcMain.on('buddy:ignore', (_e, ignore) => {
  if (buddy && !buddy.isDestroyed()) buddy.setIgnoreMouseEvents(ignore, { forward: true });
});
ipcMain.on('buddy:done', () => {
  buddyBusy = false;
  if (buddy && !buddy.isDestroyed()) {
    buddy.setIgnoreMouseEvents(true, { forward: true });
    buddy.hide();
  }
});
ipcMain.on('confetti:done', () => {
  if (confetti && !confetti.isDestroyed()) confetti.destroy();
  confetti = null;
});

// ---------- app lifecycle ----------
app.on('second-instance', showNote);

app.whenReady().then(() => {
  app.setAppUserModelId('com.mochi.todo');
  // Installed copy: start with Windows by default (once; the tray toggle can turn it off).
  if (app.isPackaged && !state.autoStartSet && !process.env.MOCHI_DATA_DIR) {
    app.setLoginItemSettings({ openAtLogin: true, path: process.execPath, args: [] });
    state.autoStartSet = true;
    save();
  }
  createNote();
  createBuddy();
  createTray();
  scheduleVisits();

  globalShortcut.register('Control+Alt+N', () => {
    if (note.isVisible() && note.isFocused()) note.hide();
    else showNote();
  });
  globalShortcut.register('Control+Alt+M', () => visit('summon'));

  screen.on('display-metrics-changed', placeBuddy);
  screen.on('display-added', placeBuddy);
  screen.on('display-removed', placeBuddy);

  // first hello a few seconds after launch
  setTimeout(() => visit('hello'), 3500);
});

app.on('before-quit', () => { quitting = true; flushSave(); });
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', (e) => e.preventDefault());
