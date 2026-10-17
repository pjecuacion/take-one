// Starts Take One: one secure window, the app:// protocol and the IPC handlers.
import { app, BrowserWindow, session } from 'electron';
import path from 'node:path';
import { applyPathOverrides, applySwitches, imagesDir, SRC_DIR, usesFakeScreen } from './paths.js';
import { registerScreenCapture } from './screen-capture.js';
import { handleAppProtocol, registerAppScheme } from './protocol.js';
import { registerIpc } from './ipc.js';
import { guardClose } from './close-guard.js';
import { waitForFinalizes } from './finalize-jobs.js';
import { createPrompter } from './prompter-window.js';

let mainWindow = null;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: 'Take One',
    backgroundColor: '#0f1115',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(SRC_DIR, 'preload', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
  });
  win.setMenu(null);
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadURL('app://take-one/renderer/index.html');
  return win;
}

function focusMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

const ALLOWED = new Set(['media', 'display-capture']); // camera, mic and screen recording only

function allowOnlyCapture() {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, permission, callback) => callback(ALLOWED.has(permission)));
  ses.setPermissionCheckHandler((_wc, permission) => ALLOWED.has(permission));
}

async function start() {
  handleAppProtocol({ srcDir: SRC_DIR, imagesDir: imagesDir(app) });
  allowOnlyCapture();
  registerIpc(app);
  const capture = registerScreenCapture({ isTest: usesFakeScreen() });
  const prompter = createPrompter(app, () => mainWindow, capture.isHidden);
  mainWindow = createWindow();
  guardClose(mainWindow);
  mainWindow.on('closed', () => prompter.close()); // the teleprompter closes with the app
}

applyPathOverrides(app);
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  applySwitches(app);
  registerAppScheme();
  app.on('second-instance', focusMainWindow);
  // With this listener Electron doesn't quit by itself, so a tidy-up (e.g. a recovery started
  // just before closing) can finish writing its MP4 first.
  app.on('window-all-closed', async () => {
    await waitForFinalizes();
    app.quit();
  });
  app.whenReady().then(start);
}
