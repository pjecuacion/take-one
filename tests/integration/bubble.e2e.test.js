/*
 * Purpose: the round camera bubble (R36).
 * Expected: with Circle and a #2244ff fill around it, the frame's corners are that colour and the
 *   middle shows the camera; dragging the bubble moves it; a take records the same look.
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders, bundled ffmpeg.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';
import { near, readPixel } from './helpers/frames.js';
import { recordFor } from './helpers/ui.js';

const BLUE = [0x22, 0x44, 0xff];
const CIRCLE = { countdown: false, bubble: { shape: 'circle', around: 'colour', aroundColour: '#2244ff' } };
const pixel = (page, x, y) => page.locator('#output').evaluate((c, [px, py]) => [...c.getContext('2d').getImageData(px, py, 1, 1).data.slice(0, 3)], [x, y]);

test('a circle bubble shows the fill around it and records it', async () => {
  const { app, page } = await launchApp({ seedSettings: CIRCLE });
  await expect.poll(async () => near(await pixel(page, 40, 40), BLUE)).toBe(true);
  expect(near(await pixel(page, 960, 540), BLUE)).toBe(false);
  const result = await recordFor(page, 2000);
  expect(near(await readPixel(result.file, 1, 40, 40), BLUE, 50)).toBe(true);
  expect(near(await readPixel(result.file, 1, 960, 540), BLUE, 50)).toBe(false);
  await closeApp(app);
});

test('dragging the bubble moves it', async () => {
  const { app, page } = await launchApp({ seedSettings: CIRCLE });
  const before = await page.evaluate(() => window.__takeOneTest.bubble());
  const box = await page.locator('#edit-layer').boundingBox();
  const scale = 1920 / box.width;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 100, start.y, { steps: 8 });
  await page.mouse.up();
  const after = await page.evaluate(() => window.__takeOneTest.bubble());
  expect(after.x - before.x).toBeCloseTo(100 * scale, -0.5);
  expect(after.w).toBeCloseTo(before.w);
  await expect(page.locator('#props h2')).toHaveText('Camera bubble');
  await closeApp(app);
});
