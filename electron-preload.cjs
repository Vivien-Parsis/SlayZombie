const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  quit: () => ipcRenderer.send('app:quit'),
  setFullscreen: (flag) => ipcRenderer.invoke('app:set-fullscreen', Boolean(flag)),
  toggleFullscreen: () => ipcRenderer.invoke('app:toggle-fullscreen'),
  isFullscreen: () => ipcRenderer.invoke('app:is-fullscreen'),
  onFullscreenChanged: (callback) => {
    const handler = (_event, isFullscreen) => callback(Boolean(isFullscreen));
    ipcRenderer.on('app:fullscreen-changed', handler);
    return () => ipcRenderer.removeListener('app:fullscreen-changed', handler);
  },
});
