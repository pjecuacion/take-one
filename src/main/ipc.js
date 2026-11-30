// IPC handlers for app info and settings, plus the feature handlers registered elsewhere.
import { ipcMain, shell } from 'electron';
import { defaultOutputFolder, imagesDir, isTestMode, lutsDir } from './paths.js';
import { createSettingsStore } from './settings-store.js';
import { registerImageIpc } from './image-ipc.js';
import { registerLutIpc } from './lut-ipc.js';
import { registerRecordingIpc } from './recording-ipc.js';

export function registerIpc(app) {
  const store = createSettingsStore(app.getPath('userData'), defaultOutputFolder(app));
  ipcMain.handle('app:info', () => ({ version: app.getVersion(), test: isTestMode() }));
  ipcMain.handle('settings:load', () => store.load());
  ipcMain.handle('settings:save', (_event, settings) => store.save(settings));
  ipcMain.handle('files:open-privacy', (_event, kind) =>
    shell.openExternal(kind === 'mic' ? 'ms-settings:privacy-microphone' : 'ms-settings:privacy-webcam'));
  registerRecordingIpc();
  registerImageIpc(imagesDir(app));
  registerLutIpc(lutsDir(app));
}
