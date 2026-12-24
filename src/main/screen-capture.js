// Lists screens and windows to record, answers the page's getDisplayMedia() with the chosen one
// (plus computer sound), and hides Take One's own windows from capture in the screen modes.
import { BrowserWindow, desktopCapturer, ipcMain, session } from 'electron';
import { displayMediaAnswer, toSourceList } from './source-list.js';

const TEST_SOURCES = [{ id: 'test:screen', name: 'Test screen', kind: 'screen', thumbnail: '', displayId: 'test' }];
const THUMBNAIL = { width: 320, height: 180 };
const NO_THUMBNAIL = { width: 0, height: 0 }; // skips drawing every window

const listSources = (thumbnailSize) => desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize });
const ownWindowIds = () => BrowserWindow.getAllWindows().map((win) => win.getMediaSourceId());

/** isTest: list a fake "Test screen" (the page plays it from the second fake camera). */
export function registerScreenCapture({ isTest }) {
  let chosen = { id: null, sound: true };
  let hidden = false;

  ipcMain.handle('screen:list-sources', async (_e, options) => {
    if (isTest) return TEST_SOURCES;
    const sources = await listSources(options?.thumbnails === false ? NO_THUMBNAIL : THUMBNAIL);
    return toSourceList(sources, ownWindowIds());
  });
  ipcMain.handle('screen:choose', (_e, id, sound) => {
    chosen = { id: String(id), sound: Boolean(sound) };
  });
  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    displayMediaAnswer(() => listSources(NO_THUMBNAIL), chosen, request.audioRequested).then(callback);
  });
  ipcMain.handle('app:hide-from-capture', (_e, on) => {
    hidden = Boolean(on);
    for (const win of BrowserWindow.getAllWindows()) win.setContentProtection(hidden);
  });

  return { isHidden: () => hidden };
}
