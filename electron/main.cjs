// Court Diary Pro — Windows desktop shell (Electron).
// Serves the built web app from http://localhost:<port> so Firebase Auth (which trusts
// "localhost" by default) and the Firestore offline cache work exactly as on the web.

const { app, BrowserWindow, Tray, Menu, shell, ipcMain, dialog, nativeImage, Notification, nativeTheme } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const APP_ID = 'in.punitmehta.courtdiarypro';
// Fixed port: the browser storage (login session, offline cache, settings) is tied to it.
const PORT = 47821;
const DIST = path.join(__dirname, '..', 'dist');
const ICON = path.join(__dirname, '..', 'build', process.platform === 'win32' ? 'icon.ico' : 'icon.png');

let mainWindow = null;
let tray = null;
let isQuitting = false;
let server = null;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain',
};

function startServer() {
  return new Promise((resolve, reject) => {
    server = http.createServer((req, res) => {
      try {
        const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        let filePath = path.normalize(path.join(DIST, urlPath));
        if (!filePath.startsWith(DIST)) { res.writeHead(403); return res.end(); }
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(DIST, 'index.html'); // single-page app fallback
        }
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-cache',
        });
        fs.createReadStream(filePath).pipe(res);
      } catch (e) {
        res.writeHead(500); res.end();
      }
    });
    server.once('error', reject);
    server.listen(PORT, 'localhost', () => resolve());
  });
}

function isFirebaseAuthPopup(url) {
  return /\/__\/auth\/(handler|iframe)/.test(url) ||
    /^https:\/\/(accounts\.google\.com|appleid\.apple\.com|[\w-]+\.firebaseapp\.com|[\w-]+\.web\.app)\//.test(url);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 650,
    title: 'Court Diary Pro',
    icon: ICON,
    backgroundColor: '#08080B',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (!process.argv.includes('--hidden')) mainWindow.show();
  });

  // Google / Apple sign-in must open as a real popup so Firebase can complete the handshake.
  // Every other link (WhatsApp, mailto, eCourts, websites) opens in the default browser/app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isFirebaseAuthPopup(url) || url === 'about:blank') {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: { width: 520, height: 700, autoHideMenuBar: true, parent: mainWindow, icon: ICON },
      };
    }
    if (/^(https?:|mailto:|tel:|whatsapp:)/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(`http://localhost:${PORT}`)) {
      event.preventDefault();
      if (/^(https?:|mailto:|tel:|whatsapp:)/i.test(url)) shell.openExternal(url);
    }
  });

  // Closing the window keeps the app in the tray so hearing reminders keep working.
  mainWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      mainWindow.hide();
      if (!app.__trayHintShown && Notification.isSupported()) {
        app.__trayHintShown = true;
        new Notification({
          title: 'Court Diary Pro is still running',
          body: 'Hearing reminders stay active. Right-click the tray icon to quit.',
          icon: ICON,
        }).show();
      }
    }
  });

  mainWindow.loadURL(`http://localhost:${PORT}/`);
}

function showWindow(tab) {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
  if (tab) mainWindow.webContents.send('cdp:navigate', tab);
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 }));
  tray.setToolTip('Court Diary Pro');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Court Diary Pro', click: () => showWindow() },
    { type: 'separator' },
    { label: "Today's Daily Diary", click: () => showWindow('daily-diary') },
    { label: 'Upcoming Hearings', click: () => showWindow('upcoming') },
    { label: 'Search Cases (Ctrl+K)', click: () => showWindow('search') },
    { label: 'Add New Case', click: () => showWindow('add-case') },
    { type: 'separator' },
    { label: 'Quit', click: () => { isQuitting = true; app.quit(); } },
  ]));
  tray.on('click', () => showWindow());
}

function registerIpc() {
  ipcMain.handle('cdp:version', () => app.getVersion());
  ipcMain.handle('cdp:get-autostart', () => app.getLoginItemSettings().openAtLogin);
  ipcMain.handle('cdp:set-autostart', (_e, enabled) => {
    app.setLoginItemSettings({ openAtLogin: !!enabled, args: ['--hidden'] });
    return app.getLoginItemSettings().openAtLogin;
  });
  ipcMain.on('cdp:focus', () => showWindow());
  ipcMain.handle('cdp:save-file', async (_e, defaultName, content) => {
    const ext = path.extname(defaultName).slice(1) || 'txt';
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: ext.toUpperCase(), extensions: [ext] }],
    });
    if (canceled || !filePath) return { saved: false };
    fs.writeFileSync(filePath, content, 'utf8');
    return { saved: true, path: filePath };
  });
}

// Google sign-in refuses browsers that identify as "Electron", so present a plain Chrome user agent.
app.userAgentFallback = app.userAgentFallback
  .replace(/\s*Electron\/[\d.]+/, '')
  .replace(/\s*court-diary-pro\/[\d.]+/i, '')
  .replace(/\s*Court Diary Pro\/[\d.]+/i, '');

// Only one copy may run (the fixed port and offline cache belong to one instance).
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showWindow());

  app.whenReady().then(async () => {
    app.setAppUserModelId(APP_ID); // required for Windows toast notifications
    nativeTheme.themeSource = 'dark'; // dark Windows title bar to match the app
    Menu.setApplicationMenu(null);
    registerIpc();
    try {
      await startServer();
    } catch (err) {
      dialog.showErrorBox(
        'Court Diary Pro could not start',
        `Port ${PORT} on this computer is already in use by another program.\n\n${err && err.message}`
      );
      app.exit(1);
      return;
    }
    createWindow();
    createTray();
  });

  app.on('before-quit', () => { isQuitting = true; if (server) server.close(); });
  app.on('window-all-closed', () => { /* stay alive in tray */ });
}
