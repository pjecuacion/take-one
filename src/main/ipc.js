// IPC handlers for app info and settings, plus the feature handlers registered elsewhere.
import { ipcMain, shell } from 'electron';
import { defaultOutputFolder, isTestMode } from './paths.js';

export function registerIpc(app) {
  ipcMain.handle('app:info', () => ({ version: app.getVersion(), test: isTestMode() }));
  ipcMain.handle('files:open-privacy', (_event, kind) =>
    shell.openExternal(kind === 'mic' ? 'ms-settings:privacy-microphone' : 'ms-settings:privacy-webcam'));
  return { outputFolder: defaultOutputFolder(app) };
}
