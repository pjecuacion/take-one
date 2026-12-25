/*
 * Purpose: move yourself inside the bubble by dragging with Ctrl held (0.18.0, R109-R111).
 * Expected: Ctrl+drag shows another part of the camera, also in a take, and the bubble stays put; a plain
 *   drag still moves the bubble; Side by side and Just you don't change; the spot is there after a restart;
 *   Auto-frame refuses with a reason and the bubble doesn't move either.
 * Related bug/lesson: none.
 * Preconditions: fake media; the camera is swapped for one with a red, a green and a blue third.
 */
import { test, expect } from '@playwright/test';
import { BLUE, dragOn, GREEN, shown, useColourCamera } from './helpers/colour-camera.js';
import { near, readPixel } from './helpers/frames.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { probeVideo } from './helpers/probe.js';
import { startTake, waitForSaved } from './helpers/ui.js';

const PLACE = { cx: 0.75, cy: 0.5, size: 0.4 };
const YOU = { x: 1440, y: 540 }; // the middle of the bubble
const seed = () => ({
  countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' },
  layout: { mode: 'bubble' }, screenBubblePlace: { landscape: PLACE },
});
const get = (page) => page.evaluate(() => window.__takeOneTest.getState());

async function ctrlDrag(page, dx) {
  await page.keyboard.down('Control');
  await dragOn(page, dx, YOU);
  await page.keyboard.up('Control');
}

test('Ctrl+drag moves you inside the bubble, also in a take, and nothing else moves', async () => {
  const { app, page, dataDir, outputDir } = await launchApp({ seedSettings: seed() });
  await useColourCamera(page, YOU);
  await startTake(page);
  await page.waitForTimeout(1500);
  await ctrlDrag(page, -400);
  await expect.poll(() => shown(page, YOU)).toBe('blue');
  await page.waitForTimeout(1500);
  await page.keyboard.press('F9');
  const { file } = await waitForSaved(page);
  expect(near(await readPixel(file, 1, YOU.x, YOU.y), GREEN)).toBe(true);
  const { durationSec } = await probeVideo(file);
  expect(near(await readPixel(file, durationSec - 0.6, YOU.x, YOU.y), BLUE)).toBe(true);

  const after = await get(page);
  expect(after.bubble.spot).toEqual({ x: 1, y: 0, zoom: 1 });
  expect(after.screenBubblePlace.landscape).toEqual(PLACE);
  expect(after.layout.spot).toBeNull();
  expect(after.framing.panX).toBe(0);
  await page.click('#layout-side');
  await expect.poll(() => shown(page, { x: 1664, y: 540 })).toBe('green');
  await page.click('#layout-camera');
  await expect.poll(() => shown(page, { x: 960, y: 540 })).toBe('green');
  await closeApp(app);

  const again = await launchApp({ dataDir, outputDir });
  expect((await get(again.page)).bubble.spot).toEqual({ x: 1, y: 0, zoom: 1 });
  await closeApp(again.app);
});

test('a plain drag still moves the bubble, and Auto-frame refuses a Ctrl+drag with a reason', async () => {
  const { app, page } = await launchApp({ seedSettings: seed() });
  await useColourCamera(page, YOU);
  await dragOn(page, -300, YOU);
  const moved = await get(page);
  expect(moved.screenBubblePlace.landscape.cx).toBeCloseTo((YOU.x - 300) / 1920, 1);
  expect(moved.bubble.spot).toBeNull();

  await page.locator('#autoframe-toggle').check();
  await page.keyboard.down('Control');
  await dragOn(page, 200, { x: YOU.x - 300, y: YOU.y });
  await page.keyboard.up('Control');
  await expect(page.locator('.message', { hasText: 'Auto-frame is placing your picture' })).toBeVisible();
  const refused = await get(page);
  expect(refused.bubble.spot).toBeNull();
  expect(refused.screenBubblePlace).toEqual(moved.screenBubblePlace);
  await closeApp(app);
});
