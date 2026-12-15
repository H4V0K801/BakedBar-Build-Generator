/* BakedBar for Windows and Mac (420.69.50): the same app as Android and the web, in an Electron window.
   The www/ folder is served from app://bakedbar/ (a private, secure origin), so the page's Content-Security-Policy,
   the Web Worker search, localStorage (Favorites, History, settings) and the clipboard work as they do in a browser.
   Nothing here talks to the network: links to web pages and email open in the default browser and mail app. */
'use strict';
const { app, BrowserWindow, Menu, net, protocol, screen, session, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

// The installed app carries its own copy of www/; when run from the project (npm start) it uses ../www.
const WWW = fs.existsSync(path.join(__dirname, 'www', 'index.html')) ? path.join(__dirname, 'www') : path.resolve(__dirname, '..', 'www');
const ORIGIN = 'app://bakedbar';
const START = ORIGIN + '/index.html';
const TITLE = 'BakedBar: Build Generator';
const IS_MAC = process.platform === 'darwin';
const FEEDBACK = 'mailto:alphametagamma420@gmail.com?subject=' + encodeURIComponent('BakedBar feedback (v' + app.getVersion() + ', ' + (IS_MAC ? 'Mac' : 'Windows') + ')');

// No explicit AppUserModelID: Windows then groups the window with the Start Menu and desktop shortcuts by the exe.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

// No background downloads: Chromium's component updater stays off (BakedBar makes no network calls).
app.commandLine.appendSwitch('disable-component-update');

// One window: opening BakedBar again brings the open one to the front.
if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadState() {
  try {
    const s = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
    // Only reuse a saved position that is still on a connected screen.
    const area = screen.getDisplayMatching(s).workArea;
    const onScreen = s.x + 80 < area.x + area.width && s.y + 40 < area.y + area.height && s.x + s.width - 80 > area.x && s.y >= area.y - 10;
    return onScreen ? s : { width: s.width, height: s.height, maximized: s.maximized };
  } catch (e) { return null; }
}
function saveState() {
  if (!win || win.isDestroyed()) return;
  try {
    const b = win.getNormalBounds();
    fs.writeFileSync(stateFile(), JSON.stringify(Object.assign({}, b, { maximized: win.isMaximized() })));
  } catch (e) { /* not fatal */ }
}

function isExternal(url) { return /^(https?:|mailto:)/i.test(url); }
function openOutside(url) { if (isExternal(url)) shell.openExternal(url); }
function run(js) { if (win && !win.isDestroyed()) win.webContents.executeJavaScript(js).catch(() => {}); }

function buildMenu() {
  const zoom = d => { if (!win) return; const wc = win.webContents; wc.setZoomLevel(d === 0 ? 0 : Math.max(-3, Math.min(4, wc.getZoomLevel() + d))); };
  const generate = { label: 'Generate', accelerator: 'CmdOrCtrl+G', click: () => run("(document.getElementById('generate')||{click(){}}).click()") };
  const about = { label: 'About BakedBar', click: () => run('window.BakedBarAbout && window.BakedBarAbout.open()') };
  const template = [
    // Mac: the first menu is the app menu (About, Hide, Quit with Cmd+Q), as every Mac app has.
    ...(IS_MAC ? [{ label: app.name, submenu: [about, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }] : []),
    { label: '&File', submenu: IS_MAC ? [generate, { type: 'separator' }, { role: 'close' }] : [
      generate,
      { type: 'separator' },
      { role: 'quit', label: 'Exit', accelerator: 'Alt+F4' }
    ] },
    { label: '&Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: '&View', submenu: [
      { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', click: () => zoom(0.5) },
      { label: 'Zoom In', accelerator: 'CmdOrCtrl+Plus', visible: false, acceleratorWorksWhenHidden: true, click: () => zoom(0.5) },
      { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => zoom(-0.5) },
      { label: 'Actual Size', accelerator: 'CmdOrCtrl+0', click: () => zoom(0) },
      { type: 'separator' },
      { role: 'togglefullscreen', label: 'Full Screen', accelerator: IS_MAC ? 'Ctrl+Cmd+F' : 'F11' },
      { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => win && win.reload() }
    ] },
    { label: '&Help', submenu: [
      { label: 'How to use BakedBar', accelerator: 'F1', click: () => run("(document.getElementById('howTo')||{click(){}}).click()") },
      ...(IS_MAC ? [] : [about]),
      { label: 'Privacy Policy', click: () => win && win.loadURL(ORIGIN + '/privacy.html') },
      { label: 'Give feedback', click: () => shell.openExternal(FEEDBACK) },
      { type: 'separator' },
      { label: 'Developer Tools', accelerator: 'CmdOrCtrl+Shift+I', click: () => win && win.webContents.toggleDevTools() }
    ] },
    ...(IS_MAC ? [{ role: 'windowMenu' }] : [])
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const st = loadState() || {};
  const wa = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({
    x: st.x, y: st.y,
    width: st.width || Math.min(1360, Math.max(960, Math.round(wa.width * 0.8))),
    height: st.height || Math.min(940, Math.max(680, Math.round(wa.height * 0.88))),
    minWidth: 720, minHeight: 560,
    backgroundColor: '#000000', // the app's own black, so there's no white flash while it loads
    title: TITLE,
    icon: path.join(__dirname, 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
    autoHideMenuBar: true, // the menu shows with Alt, like most Windows apps that draw their own UI
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, devTools: true }
  });
  if (st.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('page-title-updated', e => { e.preventDefault(); win.setTitle(TITLE); });
  win.on('close', saveState);

  // Web links and email open outside; the app never loads another site in its own window.
  win.webContents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN + '/')) { e.preventDefault(); openOutside(url); } });
  win.webContents.on('will-frame-navigate', e => { if (!e.url.startsWith(ORIGIN + '/')) { e.preventDefault(); openOutside(e.url); } });

  win.loadURL(START);
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  // app://bakedbar/<file> -> www/<file>. Nothing outside www/ can be read.
  protocol.handle('app', req => {
    const u = new URL(req.url);
    let rel = decodeURIComponent(u.pathname);
    if (!rel || rel === '/') rel = '/index.html';
    const file = path.normalize(path.join(WWW, rel));
    if (u.host !== 'bakedbar' || (file !== WWW && !file.startsWith(WWW + path.sep))) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });

  // No spell checker: it would download dictionaries from Google, and BakedBar makes no network calls. The download
  // address points nowhere as well, in case a dictionary is asked for before the switch-off takes hold.
  session.defaultSession.setSpellCheckerEnabled(false);
  try { session.defaultSession.setSpellCheckerDictionaryDownloadURL('http://127.0.0.1:9/'); } catch (e) { /* not on this platform */ }
  // The page asks for nothing (no camera, location, notifications...); say no to everything but the clipboard.
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'clipboard-sanitized-write' || perm === 'clipboard-read'));

  // Saving: a template (.txt) opens the Save dialog in Documents\Guild Wars\Templates\Skills when that folder exists,
  // so it goes straight where the game reads templates. Everything else starts in Downloads.
  session.defaultSession.on('will-download', (e, item) => {
    const name = item.getFilename();
    let dir = app.getPath('downloads');
    if (/\.txt$/i.test(name)) {
      const gw = path.join(app.getPath('documents'), 'Guild Wars', 'Templates', 'Skills');
      if (fs.existsSync(gw)) dir = gw;
    }
    item.setSaveDialogOptions({ title: 'Save ' + name, defaultPath: path.join(dir, name) });
  });

  buildMenu();
  createWindow();
});

app.on('window-all-closed', () => app.quit());
