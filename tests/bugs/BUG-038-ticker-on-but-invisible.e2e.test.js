/*
 * Purpose: BUG-038, the ticker was switched on without a message and nothing showed, so its look couldn't be judged.
 * Expected: while the box is empty the preview shows a sample that follows the size and colour; the sample never gets
 *   into a video, not even in its first frame without a countdown; after the take the sample is back.
 * Related bug/lesson: BUG-038.
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { near, readPixelTrack } from '../integration/helpers/frames.js';
import { closeApp, launchApp } from '../integration/helpers/launch.js';
import { startTake, waitForSaved } from '../integration/helpers/ui.js';

const RED = [255, 0, 0];

/** One pixel of the preview, on the 1080p grid. */
const previewPixel = (page, x, y) => page.evaluate(([px, py]) => {
  const canvas = document.querySelector('#output');
  const copy = new OffscreenCanvas(1, 1).getContext('2d');
  copy.drawImage(canvas, px, py, 1, 1, 0, 0, 1, 1);
  return [...copy.getImageData(0, 0, 1, 1).data].slice(0, 3);
}, [x, y]);
const isRed = async (page, y) => near(await previewPixel(page, 960, y), RED, 30);

test('BUG-038: an empty ticker shows a sample in the preview, but never in the video', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  expect(await isRed(page, 3)).toBe(false);
  await page.check('#ticker-toggle');
  await page.fill('#ticker-colour', '#ff0000');
  await page.fill('#ticker-strength', '1');
  await page.fill('#ticker-size', '30'); // a bar of 57 pixels
  await expect.poll(() => isRed(page, 3)).toBe(true);
  expect(await isRed(page, 140)).toBe(false);
  await page.fill('#ticker-size', '76'); // 144 pixels
  await expect.poll(() => isRed(page, 140)).toBe(true);
  if (process.env.TAKEONE_SHOT) await page.screenshot({ path: process.env.TAKEONE_SHOT });

  await startTake(page);
  await expect.poll(() => isRed(page, 3)).toBe(false);
  await page.waitForTimeout(1500);
  await page.keyboard.press('F9');
  const { file } = await waitForSaved(page);
  const pixels = await readPixelTrack(file, 960, 3);
  expect(pixels.length).toBeGreaterThan(20);
  expect(pixels.filter((rgb) => near(rgb, RED, 60))).toEqual([]);
  await expect.poll(() => isRed(page, 3)).toBe(true);
  await closeApp(app);
});
