import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isDev = process.argv.includes('--dev');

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

  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    icon: iconPath,
    backgroundColor: '#0b0a09',
    autoHideMenuBar: true,
    show: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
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

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
}).catch(console.error);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
