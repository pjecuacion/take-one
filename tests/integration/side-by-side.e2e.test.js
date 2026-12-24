/*
 * Purpose: the side-by-side layout in the real app (R82-R85).
 * Expected: each moving background records a 1920x1080 take at a steady ~30 fps with no big gap; the
 *   saved video shows the chosen colour behind the boxes and pictures inside them, on the sides
 *   chosen.
 * Related bug/lesson: LESSON-005 (check the largest gap, not only the average).
 * Preconditions: fake media (a second fake camera plays the "Test screen"), temp folders.
 */
import { test, expect } from '@playwright/test';
import { near, readPixel } from './helpers/frames.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { largestFrameGap, probeVideo } from './helpers/probe.js';
import { recordFor } from './helpers/ui.js';

const COLOUR = [32, 64, 160];
const seed = (layout) => ({
  countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' },
  layout: { mode: 'side', colour: '#2040a0', ...layout },
});
const open = async (layout) => {
  const started = await launchApp({ seedSettings: seed(layout) });
  await started.page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()), null, { timeout: 15_000 });
  return started;
};

async function expectSmooth(file) {
  const info = await probeVideo(file, { countFrames: true });
  expect(info.video).toMatchObject({ width: 1920, height: 1080 });
  expect(info.video.frames).toBeGreaterThanOrEqual(Math.floor(0.9 * 30 * info.durationSec));
  expect(await largestFrameGap(file)).toBeLessThan(0.2);
}

for (const motion of ['black', 'glow', 'waves', 'dots', 'ribbons']) {
  test(`${motion}: a take stays smooth`, async () => {
    const { app, page } = await open({ behind: 'moving', motion });
    const { file } = await recordFor(page, 3000);
    await expectSmooth(file);
    await closeApp(app);
  });
}

for (const [cameraSide, gapX] of [['right', 1342], ['left', 578]]) {
  test(`camera on the ${cameraSide}: colour behind, pictures in the boxes`, async () => {
    const { app, page } = await open({ behind: 'colour', cameraSide });
    const { file } = await recordFor(page, 1500);
    for (const [x, y] of [[30, 540], [1890, 540], [gapX, 540], [960, 40]]) {
      expect(near(await readPixel(file, 0.8, x, y), COLOUR), `background at ${x},${y}`).toBe(true);
    }
    const [tallX, screenX] = cameraSide === 'right' ? [1613, 689] : [307, 1231];
    // The tall camera reaches higher than the screen: at y 130 only the camera's column is covered.
    expect(near(await readPixel(file, 0.8, tallX, 130), COLOUR)).toBe(false);
    expect(near(await readPixel(file, 0.8, screenX, 130), COLOUR)).toBe(true);
    expect(near(await readPixel(file, 0.8, screenX, 540), COLOUR)).toBe(false);
    await closeApp(app);
  });
}
