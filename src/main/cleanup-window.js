// The "Take One Enhance" window (R59–R64, R67): enhances or cleans up the sound of videos and
// sound files, one at a time. It never opens the camera or mic. Its one setting (R62) is kept in
// cleanup.json. (It was "Take One Clean-up" before 0.9.0; the code keeps that name.)
import { BrowserWindow, dialog, ipcMain, shell } from 'electron';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { accepts, normalizeCleanUpSettings, SOUND_EXTS, VIDEO_EXTS } from '../shared/file-cleanup-plan.js';
import { createEnhancer } from './enhance/index.js';
import { cleanUpFile } from './file-cleanup.js';
import { trackFinalize } from './finalize-jobs.js';
import { createJsonStore } from './json-store.js';
import { isTestMode, SRC_DIR } from './paths.js';

const usable = (file) => typeof file === 'string' && path.isAbsolute(file) && accepts(file);

async function chooseFiles(win) {
  if (isTestMode() && process.env.TAKEONE_TEST_CLEANUP_FILES) {
    return process.env.TAKEONE_TEST_CLEANUP_FILES.split(path.delimiter);
  }
  const result = await dialog.showOpenDialog(win, {
    title: 'Choose videos or sound files to enhance',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Videos and sound files', extensions: [...VIDEO_EXTS, ...SOUND_EXTS] }],
  });
  return result.canceled ? [] : result.filePaths;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 640, height: 480, minWidth: 460, minHeight: 320,
    title: 'Take One Enhance', backgroundColor: '#0f1115', autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(SRC_DIR, 'preload', 'cleanup-preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  win.setMenu(null);
  win.webContents.on('will-navigate', (e) => e.preventDefault()); // a dropped file must not open
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadURL('app://take-one/renderer/cleanup/index.html');
  return win;
}

export function createCleanUp(app) {
  const settings = createJsonStore(path.join(app.getPath('userData'), 'cleanup.json'), normalizeCleanUpSettings);
  let win = null;
  let pageReady = false;
  let waiting = []; // files that arrived before the page could take them
  let stop = null; // stops the file being cleaned when the window closes
  const enhancer = createEnhancer(app); // the AI voice model for Pro mic (R67)

  function hand(files) {
    if (!files.length) return;
    if (pageReady) win.webContents.send('cleanup:files', files);
    else waiting.push(...files);
  }

  /** Opens the window (or brings it forward) and gives it these files (Send to, shortcuts). */
  function open(files = []) {
    if (!win) {
      win = createWindow();
      win.on('closed', () => {
        win = null;
        pageReady = false;
        waiting = [];
        stop?.abort(); // the half-made copy is removed; the original was never touched
      });
    } else {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
    hand(files.filter((file) => typeof file === 'string' && path.isAbsolute(file))); // the page says if one can't be cleaned
  }

  function run(event, file, mode) {
    if (!usable(file) || !existsSync(file)) return { ok: false, reason: "Take One can't find this file." };
    const controller = new AbortController();
    stop = controller;
    const onProgress = (fraction, stage = 'clean') => {
      if (!event.sender.isDestroyed()) event.sender.send('cleanup:progress', file, fraction, stage);
    };
    const job = cleanUpFile(file, { mode, onProgress, signal: controller.signal, enhancer })
      .catch((err) => ({ ok: false, reason: controller.signal.aborted ? 'Stopped.' : `Something went wrong: ${err.message}` }))
      .finally(() => { if (stop === controller) stop = null; });
    return trackFinalize(job); // the app waits for the .part file to be tidied before quitting
  }

  ipcMain.handle('cleanup:open', () => open()); // the button in Take One's window (R66)
  ipcMain.handle('cleanup:load', () => settings.load());
  ipcMain.handle('cleanup:save', (_e, value) => settings.save(value));
  ipcMain.handle('cleanup:take-waiting', () => {
    pageReady = true;
    const files = waiting;
    waiting = [];
    return files;
  });
  ipcMain.handle('cleanup:choose', (event) => chooseFiles(BrowserWindow.fromWebContents(event.sender)));
  ipcMain.handle('cleanup:run', (event, file, mode) => run(event, file, mode));
  ipcMain.handle('cleanup:show', (_e, file) => { if (usable(file)) shell.showItemInFolder(file); });
  ipcMain.handle('cleanup:play', (_e, file) => (usable(file) ? shell.openPath(file) : 'not a video or sound file'));
  return { open };
}
