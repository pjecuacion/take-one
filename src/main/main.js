// Starts Take One: one secure window (or only the teleprompter, R52, or only the clean-up window,
// R59), the app:// protocol and the IPC handlers.
import { app, BrowserWindow, globalShortcut, ipcMain, screen, session } from 'electron';
import path from 'node:path';
import { applyPathOverrides, applySwitches, imagesDir, SRC_DIR, usesFakeScreen } from './paths.js';
import { registerScreenCapture } from './screen-capture.js';
import { handleAppProtocol, registerAppScheme } from './protocol.js';
import { registerIpc } from './ipc.js';
import { createCursorWatch } from './cursor-watch.js';
import { createLayoutHotkeys, ZOOM_KEYS } from './layout-hotkeys.js';
import { guardClose } from './close-guard.js';
import { waitForFinalizes } from './finalize-jobs.js';
import { createPrompter } from './prompter-window.js';
import { createCleanUp } from './cleanup-window.js';
import { filesToCleanUp, wantsCleanUp, wantsPrompterOnly } from './start-mode.js';

let mainWindow = null;
let prompter = null;
let cleanUp = null;
const tellPage = (channel) => (value) => mainWindow?.webContents.send(channel, value);
const layoutKeys = createLayoutHotkeys({ shortcuts: globalShortcut, onPress: tellPage('layout:key') });
const zoomKeys = createLayoutHotkeys({ shortcuts: globalShortcut, onPress: tellPage('zoom:key'), keys: ZOOM_KEYS });
let watchMouse = null; // made once Electron is ready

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
    layoutKeys.set(false); // other apps can use the keys again
    zoomKeys.set(false);
    watchMouse(null);
    prompter.close(); // the teleprompter closes with the app
  });
}

/** Opens what this start asks for: the clean-up window (R59), the teleprompter (R52) or Take One. */
function openFor(argv) {
  if (wantsCleanUp(argv, app.getAppPath())) cleanUp.open(filesToCleanUp(argv, app.getAppPath()));
  else if (wantsPrompterOnly(argv)) prompter.open({ focus: true });
  else openMainWindow();
}

/** Take One started again (a shortcut, or Send to) while it's open. */
function onSecondStart(_event, argv) {
  if (!prompter) return; // still starting up
  openFor(argv);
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
  ipcMain.handle('layout:hold-keys', (_e, on) => layoutKeys.set(on));
  ipcMain.handle('zoom:hold-key', (_e, on) => zoomKeys.set(on));
  watchMouse = createCursorWatch({ screen, send: tellPage('zoom:mouse') });
  ipcMain.handle('zoom:watch', (_e, displayId) => watchMouse(displayId));
  const capture = registerScreenCapture({ isTest: usesFakeScreen() });
  // On its own, the teleprompter is always hidden from screen recordings and screen sharing.
  prompter = createPrompter(app, () => mainWindow, () => !mainWindow || capture.isHidden());
  cleanUp = createCleanUp(app);
  openFor(process.argv);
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
