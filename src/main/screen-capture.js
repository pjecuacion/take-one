// Lists screens and windows to record, answers the page's getDisplayMedia() with the chosen one
// (plus computer sound), and hides Take One's own windows from capture in the screen modes.
import { BrowserWindow, desktopCapturer, ipcMain, session } from 'electron';
import { toSourceList } from './source-list.js';

const TEST_SOURCES = [{ id: 'test:screen', name: 'Test screen', kind: 'screen', thumbnail: '' }];

/** isTest: list a fake "Test screen" (the page plays it from the second fake camera). */
export function registerScreenCapture({ isTest }) {
  let chosen = { id: null, sound: true };
  let hidden = false;

  ipcMain.handle('screen:list-sources', async () => {
    if (isTest) return TEST_SOURCES;
    const sources = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 320, height: 180 } });
    return toSourceList(sources);
  });
  ipcMain.handle('screen:choose', (_e, id, sound) => {
    chosen = { id: String(id), sound: Boolean(sound) };
  });
  session.defaultSession.setDisplayMediaRequestHandler(async (request, callback) => {
    // 0×0: no thumbnails needed here, which saves drawing every window
    const sources = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } });
    const source = sources.find((s) => s.id === chosen.id);
    if (!source) return callback({}); // nothing chosen (or it's gone): the page's request fails
    const withSound = chosen.sound && request.audioRequested;
    return callback({ video: source, ...(withSound ? { audio: 'loopback' } : {}) });
  });
  ipcMain.handle('app:hide-from-capture', (_e, on) => {
    hidden = Boolean(on);
    for (const win of BrowserWindow.getAllWindows()) win.setContentProtection(hidden);
  });

  return { isHidden: () => hidden };
}
