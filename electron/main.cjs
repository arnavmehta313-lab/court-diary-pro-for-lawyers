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
    backgroundColor: '#13120F',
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
    { label: 'Update Dates from eCourts', click: () => showWindow('ecourts') },
    { label: 'Add New Case', click: () => showWindow('add-case') },
    { type: 'separator' },
    { label: 'Quit', click: () => { isQuitting = true; app.quit(); } },
  ]));
  tray.on('click', () => showWindow());
}


// ---------------------------------------------------------------------------
// eCourts lookup window
// Opens the official eCourts page, fills the CNR and waits for the advocate to type
// the CAPTCHA. Then it reads the case-status table on the page and returns the fields.
// ---------------------------------------------------------------------------
let ecourtsWin = null;
let ecourtsRequest = null; // { cnr, title, index, total, resolve }

// CDP_ECOURTS_TEST_BASE lets automated tests point at a local copy of the portal.
const ECOURTS_TEST = process.env.CDP_ECOURTS_TEST_BASE;
const ECOURTS_DISTRICT = ECOURTS_TEST ? ECOURTS_TEST + '/district.html' : 'https://services.ecourts.gov.in/ecourtindia_v6/';
const ECOURTS_HC = ECOURTS_TEST ? ECOURTS_TEST + '/hc.html' : 'https://hcservices.ecourts.gov.in/hcservices/main.php';
const isEcourtsUrl = (u) => /^https:\/\/(services|hcservices)\.ecourts\.gov\.in\//.test(u);

function ecourtsFillScript(req) {
  const data = JSON.stringify(req);
  return `(() => {
    const req = ${data};
    window.__cdpSkip = false;
    const fill = () => {
      const inp = document.querySelector('#cino');
      if (!inp) return false;
      inp.value = req.cnr;
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      const cap = document.querySelector('#fcaptcha_code, #captcha');
      if (cap) {
        cap.value = '';
        cap.focus();
        if (!cap.__cdpBound) {
          cap.__cdpBound = true;
          cap.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); const b = document.querySelector('#searchbtn'); b && b.click(); }
          });
        }
      }
      let bar = document.getElementById('__cdp_bar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = '__cdp_bar';
        bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#1B1A17;color:#F3F0EA;font:14px Segoe UI,Arial,sans-serif;padding:12px 18px;display:flex;align-items:center;gap:14px;border-top:3px solid #C9A04A;box-shadow:0 -4px 16px rgba(0,0,0,.25)';
        const txt = document.createElement('div'); txt.id = '__cdp_txt'; txt.style.flex = '1';
        const skip = document.createElement('button');
        skip.textContent = 'Skip this case';
        skip.style.cssText = 'background:transparent;color:#F3F0EA;border:1px solid #6E5A2E;border-radius:6px;padding:7px 14px;cursor:pointer;font:600 13px Segoe UI,Arial';
        skip.onclick = () => { window.__cdpSkip = true; };
        bar.appendChild(txt); bar.appendChild(skip);
        document.body.appendChild(bar);
        document.body.style.paddingBottom = '70px';
      }
      const t = document.getElementById('__cdp_txt');
      t.textContent = '';
      const b1 = document.createElement('b'); b1.textContent = 'Court Diary Pro  ·  Case ' + req.index + ' of ' + req.total + ':  ';
      const s1 = document.createElement('span'); s1.textContent = req.title + '  (CNR ' + req.cnr + ')';
      const br = document.createElement('div'); br.style.cssText = 'color:#D9B45A;margin-top:3px';
      br.textContent = 'Type the characters from the picture and press Enter. The next date is saved automatically.';
      t.appendChild(b1); t.appendChild(s1); t.appendChild(br);
      return true;
    };
    if (!fill()) { let n = 0; const iv = setInterval(() => { if (fill() || ++n > 30) clearInterval(iv); }, 500); }
    return true;
  })()`;
}

const ecourtsExtract = (cnr) => `(() => {
  const cnr = ${JSON.stringify(cnr)};
  if (window.__cdpSkip) return { state: 'skipped' };
  const body = (document.body && document.body.innerText) || '';
  const fields = {};
  document.querySelectorAll('tr').forEach((tr) => {
    if (tr.closest('#__cdp_bar')) return;
    const cells = Array.from(tr.querySelectorAll('th,td')).map((c) => (c.innerText || '').replace(/\\s+/g, ' ').trim()).filter(Boolean);
    for (let i = 0; i + 1 < cells.length; i += 2) {
      const k = cells[i].replace(/:\\s*$/, '').trim();
      if (k.length > 1 && k.length < 60 && !(k in fields)) fields[k] = cells[i + 1];
    }
  });
  // Some portals use <label>/<span> pairs instead of tables
  document.querySelectorAll('label, strong, b').forEach((el) => {
    const k = (el.innerText || '').replace(/:\\s*$/, '').trim();
    if (!/next hearing date|case stage|stage of case|decision date|case status|nature of disposal/i.test(k) || (k in fields)) return;
    const v = el.nextElementSibling ? (el.nextElementSibling.innerText || '').trim() : '';
    if (v) fields[k] = v.replace(/^:\\s*/, '');
  });
  const keys = Object.keys(fields).join('|');
  const hasDate = /next hearing date|next date|decision date|date of decision/i.test(keys);
  const hasStatus = /case status|stage of case|case stage/i.test(keys);
  if (hasDate || (hasStatus && body.replace(/[^A-Za-z0-9]/g, '').toUpperCase().includes(cnr))) {
    return { state: 'result', fields };
  }
  if (/(record|case)[^.]{0,30}not (found|exist)|does not exist|no record found|invalid cnr/i.test(body)) {
    return { state: 'notfound', message: (body.match(/[^\\n]*(not found|not exist|does not exist|no record found|invalid cnr)[^\\n]*/i) || [''])[0].slice(0, 160) };
  }
  return { state: 'waiting' };
})()`;

function finishEcourts(result) {
  if (!ecourtsRequest) return;
  const { resolve } = ecourtsRequest;
  ecourtsRequest = null;
  resolve(result);
}

function ensureEcourtsWindow() {
  if (ecourtsWin && !ecourtsWin.isDestroyed()) return ecourtsWin;
  ecourtsWin = new BrowserWindow({
    width: 1100,
    height: 820,
    parent: mainWindow || undefined,
    title: 'eCourts — Court Diary Pro',
    icon: ICON,
    autoHideMenuBar: true,
    backgroundColor: '#FFFFFF',
    webPreferences: { partition: 'persist:ecourts', contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  ecourtsWin.webContents.setWindowOpenHandler(({ url }) => {
    if (isEcourtsUrl(url)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });
  // Re-fill after any reload/navigation inside the portal.
  ecourtsWin.webContents.on('did-finish-load', () => {
    if (ecourtsRequest && ecourtsWin && !ecourtsWin.isDestroyed()) {
      ecourtsWin.webContents.executeJavaScript(ecourtsFillScript(ecourtsRequest)).catch(() => {});
    }
  });
  ecourtsWin.on('closed', () => {
    ecourtsWin = null;
    finishEcourts({ status: 'cancelled' });
  });
  return ecourtsWin;
}

async function pollEcourts(token) {
  const started = Date.now();
  while (ecourtsRequest && ecourtsRequest.token === token) {
    await new Promise((r) => setTimeout(r, 1000));
    if (!ecourtsRequest || ecourtsRequest.token !== token) return;
    if (!ecourtsWin || ecourtsWin.isDestroyed()) return finishEcourts({ status: 'cancelled' });
    if (Date.now() - started > 6 * 60 * 1000) return finishEcourts({ status: 'timeout', message: 'No search was made within 6 minutes.' });
    let res;
    try { res = await ecourtsWin.webContents.executeJavaScript(ecourtsExtract(ecourtsRequest.cnr)); } catch { continue; }
    if (!res || res.state === 'waiting') continue;
    if (res.state === 'result') return finishEcourts({ status: 'found', fields: res.fields, url: ecourtsWin.webContents.getURL() });
    if (res.state === 'notfound') return finishEcourts({ status: 'notfound', message: res.message });
    if (res.state === 'skipped') return finishEcourts({ status: 'skipped' });
  }
}

function registerEcourtsIpc() {
  ipcMain.handle('cdp:ecourts-lookup', async (_e, req) => {
    const cnr = String(req && req.cnr || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (!/^[A-Z]{4}\d{12}$/.test(cnr)) return { status: 'invalid', message: 'CNR must be 16 letters/digits.' };
    if (ecourtsRequest) finishEcourts({ status: 'cancelled' }); // only one lookup at a time
    const win = ensureEcourtsWindow();
    return new Promise((resolve) => {
      const token = Date.now() + Math.random();
      ecourtsRequest = {
        token, resolve, cnr,
        title: String(req.title || '').slice(0, 140),
        index: Number(req.index) || 1, total: Number(req.total) || 1,
      };
      const target = /^[A-Z]{2}HC/.test(cnr) ? ECOURTS_HC : ECOURTS_DISTRICT;
      win.loadURL(target).catch((err) => finishEcourts({ status: 'error', message: 'Could not open eCourts: ' + (err && err.message) }));
      win.show();
      win.focus();
      pollEcourts(token);
    });
  });
  ipcMain.on('cdp:ecourts-close', () => {
    finishEcourts({ status: 'cancelled' });
    if (ecourtsWin && !ecourtsWin.isDestroyed()) ecourtsWin.close();
  });
}

function registerIpc() {
  registerEcourtsIpc();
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
