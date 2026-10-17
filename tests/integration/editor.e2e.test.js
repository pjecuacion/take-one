/*
 * Purpose: editing overlays with the mouse and keyboard on the preview, and keeping the editing
 *   handles out of the recording (R12, R15).
 * Expected: dragging moves the box by the right amount; pulling a corner resizes it; Delete
 *   removes it and Ctrl+Z brings it back; in a recorded frame the box is there but the blue
 *   selection handle is not.
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders, bundled ffmpeg.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';
import { near, readPixel } from './helpers/frames.js';
import { recordFor } from './helpers/ui.js';

const RED = [0xe1, 0x1d, 0x48];
const SELECT_BLUE = [0x38, 0xbd, 0xf8];
const firstOverlay = (page) => page.evaluate(() => window.__takeOneTest.getState().overlays.landscape[0]);

/** Screen point for an output-canvas point. */
async function screenPoint(page, x, y) {
  const box = await page.locator('#edit-layer').boundingBox();
  return { x: box.x + (x / 1920) * box.width, y: box.y + (y / 1080) * box.height, scale: 1920 / box.width };
}

async function dragOnPreview(page, from, to) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

test('drag moves the box', async () => {
  const { app, page } = await launchApp();
  await page.click('#add-box');
  const before = await firstOverlay(page);
  const centre = await screenPoint(page, 960, 540);
  await dragOnPreview(page, centre, { x: centre.x + 100, y: centre.y + 50 });
  const after = await firstOverlay(page);
  expect(after.x - before.x).toBeCloseTo(100 * centre.scale, -0.5);
  expect(after.y - before.y).toBeCloseTo(50 * centre.scale, -0.5);
  await closeApp(app);
});

test('pulling a corner resizes; Delete removes; Ctrl+Z brings it back', async () => {
  const { app, page } = await launchApp();
  await page.click('#add-box');
  const before = await firstOverlay(page);
  const corner = await screenPoint(page, before.x + before.w, before.y + before.h);
  await dragOnPreview(page, corner, { x: corner.x + 60, y: corner.y + 40 });
  const after = await firstOverlay(page);
  expect(after.w).toBeGreaterThan(before.w + 50);
  expect(after.h).toBeGreaterThan(before.h + 30);
  expect(after.x).toBeCloseTo(before.x, 0);

  await page.keyboard.press('Delete');
  await expect(page.locator('.layer-row')).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(page.locator('.layer-row')).toHaveCount(1);
  await closeApp(app);
});

test('the overlay is recorded, the selection handles are not', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  await page.click('#add-box'); // stays selected, so its handles are showing
  const box = await firstOverlay(page);
  expect(await page.evaluate(() => window.__takeOneTest.getSelectedId())).toBe(box.id);
  const result = await recordFor(page, 2000);
  expect(near(await readPixel(result.file, 1, 960, 540), RED)).toBe(true);
  const handle = await readPixel(result.file, 1, box.x + box.w, box.y + box.h);
  expect(near(handle, SELECT_BLUE)).toBe(false);
  await closeApp(app);
});
