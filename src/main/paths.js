// Where things live on disk, plus the switches and overrides the app and its tests need.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SRC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function isTestMode() {
  return process.env.TAKEONE_TEST === '1';
}

/** Tests use a fake "Test screen" unless TAKEONE_REAL_SCREEN=1 asks for the real screens. */
export function usesFakeScreen() {
  return process.env.TAKEONE_FAKE_MEDIA === '1' && process.env.TAKEONE_REAL_SCREEN !== '1';
}

export function applyPathOverrides(app) {
  if (process.env.TAKEONE_DATA_DIR) app.setPath('userData', process.env.TAKEONE_DATA_DIR);
}

export function applySwitches(app) {
  // Keep drawing and timers running when the window is hidden, covered or minimised.
  app.commandLine.appendSwitch('disable-renderer-backgrounding');
  app.commandLine.appendSwitch('disable-background-timer-throttling');
  app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
  if (process.env.TAKEONE_FAKE_MEDIA === '1') {
    // Two fake cameras: the second one plays the "Test screen" in screen-recording tests.
    app.commandLine.appendSwitch('use-fake-device-for-media-stream', 'fps=30,device-count=2');
    // Approves requests without asking. Not for a real-screen check: it would answer
    // getDisplayMedia() with Chromium's fake screen instead of asking Take One's handler.
    if (process.env.TAKEONE_REAL_SCREEN !== '1') app.commandLine.appendSwitch('use-fake-ui-for-media-stream');
    // Tests can play a video file as the camera (.y4m or .mjpeg).
    if (process.env.TAKEONE_FAKE_VIDEO) {
      app.commandLine.appendSwitch('use-file-for-fake-video-capture', process.env.TAKEONE_FAKE_VIDEO);
    }
  }
}

export function defaultOutputFolder(app) {
  return process.env.TAKEONE_OUTPUT_DIR || path.join(app.getPath('videos'), 'Take One');
}

export function imagesDir(app) {
  return path.join(app.getPath('userData'), 'overlay-images');
}

export function lutsDir(app) {
  return path.join(app.getPath('userData'), 'luts');
}
