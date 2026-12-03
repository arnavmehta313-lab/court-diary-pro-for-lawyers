// Exposes a small, safe API to the web app as window.courtDiaryDesktop.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('courtDiaryDesktop', {
  isDesktop: true,
  platform: process.platform,
  getVersion: () => ipcRenderer.invoke('cdp:version'),
  getAutoStart: () => ipcRenderer.invoke('cdp:get-autostart'),
  setAutoStart: (enabled) => ipcRenderer.invoke('cdp:set-autostart', !!enabled),
  focusWindow: () => ipcRenderer.send('cdp:focus'),
  saveFile: (defaultName, content) => ipcRenderer.invoke('cdp:save-file', String(defaultName), String(content)),
  ecourtsLookup: (req) => ipcRenderer.invoke('cdp:ecourts-lookup', {
    cnr: String(req.cnr || ''), title: String(req.title || ''), index: Number(req.index) || 1, total: Number(req.total) || 1,
  }),
  ecourtsClose: () => ipcRenderer.send('cdp:ecourts-close'),
  onNavigate: (cb) => {
    const handler = (_e, tab) => cb(tab);
    ipcRenderer.on('cdp:navigate', handler);
    return () => ipcRenderer.removeListener('cdp:navigate', handler);
  },
});
