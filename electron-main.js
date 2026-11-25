import { app, BrowserWindow, ipcMain, Menu } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = process.argv.includes('--dev');

/** @type {BrowserWindow | null} */
let mainWindow = null;

function isServerAvailable(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}`, (res) => {
      resolve(res.statusCode != null && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(800, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function createWindow() {
  const iconPath = path.join(__dirname, 'public', 'icon.ico');
  const preloadPath = path.join(__dirname, 'electron-preload.cjs');

  // Supprime la barre de menu système par défaut pour une immersion plein écran propre
  Menu.setApplicationMenu(null);

  const win = new BrowserWindow({
    title: 'SlayZombie',
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    icon: iconPath,
    backgroundColor: '#0b0a09',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: true,
    },
  });

  mainWindow = win;

  win.once('ready-to-show', () => {
    win.show();
    win.focus();
  });

  // Synchronise l'état plein écran natif vers l'interface du jeu
  win.on('enter-full-screen', () => {
    win.webContents.send('app:fullscreen-changed', true);
  });
  win.on('leave-full-screen', () => {
    win.webContents.send('app:fullscreen-changed', false);
  });

  // Raccourcis natifs : F11 / Alt+Entrée (plein écran) et F12 / Ctrl+Shift+I (DevTools pour `debug()`)
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;

    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      event.preventDefault();
      win.setFullScreen(!win.isFullScreen());
      return;
    }

    if (input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')) {
      event.preventDefault();
      win.webContents.toggleDevTools();
    }
  });

  win.on('closed', () => {
    if (mainWindow === win) mainWindow = null;
  });

  const distPath = path.join(__dirname, 'dist', 'index.html');

  if (isDev) {
    const viteRunning = await isServerAvailable(5173);
    if (viteRunning) {
      await win.loadURL('http://127.0.0.1:5173').catch(() => {
        void win.loadFile(distPath).catch(console.error);
      });
      return;
    }
  }

  void win.loadFile(distPath).catch(console.error);
}

// ───────────────────────────── Pont IPC Renderer ↔ Main ─────────────────────────────

ipcMain.on('app:quit', () => {
  app.quit();
});

ipcMain.handle('app:set-fullscreen', (event, flag) => {
  const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
  if (!win) return false;
  win.setFullScreen(Boolean(flag));
  return win.isFullScreen();
});

ipcMain.handle('app:toggle-fullscreen', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
  if (!win) return false;
  win.setFullScreen(!win.isFullScreen());
  return win.isFullScreen();
});

ipcMain.handle('app:is-fullscreen', (event) => {
  const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
  return win ? win.isFullScreen() : false;
});

app.whenReady().then(() => {
  void createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      void createWindow();
    }
  });
}).catch(console.error);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
