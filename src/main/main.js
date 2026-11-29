// Starts Take One: one secure window (or only the teleprompter, R52), the app:// protocol and
// the IPC handlers.
import { app, BrowserWindow, session } from 'electron';
import path from 'node:path';
import { applyPathOverrides, applySwitches, imagesDir, SRC_DIR, usesFakeScreen } from './paths.js';
import { registerScreenCapture } from './screen-capture.js';
import { handleAppProtocol, registerAppScheme } from './protocol.js';
import { registerIpc } from './ipc.js';
import { guardClose } from './close-guard.js';
import { waitForFinalizes } from './finalize-jobs.js';
import { createPrompter } from './prompter-window.js';
import { wantsPrompterOnly } from './start-mode.js';

let mainWindow = null;
let prompter = null;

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
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

/** The recorder window. It opens the camera and mic, so the teleprompter-only start skips it. */
function openMainWindow() {
  if (mainWindow) return focusMainWindow();
  mainWindow = createWindow();
  guardClose(mainWindow);
  mainWindow.on('closed', () => {
    mainWindow = null;
    prompter.close(); // the teleprompter closes with the app
  });
}

/** Take One started again (e.g. a shortcut) while it's open: show what that shortcut asks for. */
function onSecondStart(_event, argv) {
  if (!prompter) return; // still starting up
  if (wantsPrompterOnly(argv)) prompter.open({ focus: true });
  else openMainWindow();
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
  // On its own, the teleprompter is always hidden from screen recordings and screen sharing.
  prompter = createPrompter(app, () => mainWindow, () => !mainWindow || capture.isHidden());
  if (wantsPrompterOnly(process.argv)) prompter.open({ focus: true });
  else openMainWindow();
}

applyPathOverrides(app);
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  applySwitches(app);
  registerAppScheme();
  app.on('second-instance', onSecondStart);
  // With this listener Electron doesn't quit by itself, so a tidy-up (e.g. a recovery started
  // just before closing) can finish writing its MP4 first.
  app.on('window-all-closed', async () => {
    await waitForFinalizes();
    app.quit();
  });
  app.whenReady().then(start);
}
