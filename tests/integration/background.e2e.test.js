/*
 * Purpose: Teams-style background effects work in the real app (R35, R39).
 * Expected: the cut-out engine starts (MediaPipe + model load under the app's security rules)
 *   with no error banner. The fake camera has no person, so the chosen backdrop fills the picture:
 *   green screen → green, Colour #2244ff → that colour, Picture (red) → red, Blur → neither green
 *   nor the same as no effect. A green-screen take records green.
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders, bundled ffmpeg; TAKEONE_TEST_IMAGE for the picture.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, makeTempDir } from './helpers/launch.js';
import { near, readPixel } from './helpers/frames.js';
import { recordFor } from './helpers/ui.js';

/** Colours at a 3×3 grid of points on the preview. */
const grid = (page) => page.locator('#output').evaluate((c) => {
  const ctx = c.getContext('2d');
  const points = [];
  for (let i = 1; i <= 3; i += 1) {
    for (let j = 1; j <= 3; j += 1) points.push([...ctx.getImageData((c.width * i) / 4, (c.height * j) / 4, 1, 1).data.slice(0, 3)]);
  }
  return points;
});
const mostly = (points, rgb) => points.filter((p) => near(p, rgb, 50)).length >= 7;

async function chooseBackground(page, mode) {
  await page.selectOption('#bg-mode', mode);
  await expect.poll(() => page.evaluate(() => window.__takeOneTest.segmenterReady()), { timeout: 20_000 }).toBe(true);
}

test('green screen, colour and blur fill the picture behind you', async () => {
  const { app, page } = await launchApp();
  const plain = await grid(page);
  await chooseBackground(page, 'green');
  await expect.poll(async () => mostly(await grid(page), [0, 255, 0])).toBe(true);

  await page.selectOption('#bg-mode', 'colour');
  await page.locator('#bg-colour').evaluate((el) => {
    el.value = '#2244ff';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect.poll(async () => mostly(await grid(page), [0x22, 0x44, 0xff])).toBe(true);

  await page.selectOption('#bg-mode', 'blur');
  const blurred = await grid(page);
  expect(mostly(blurred, [0, 255, 0])).toBe(false);
  expect(blurred).not.toEqual(plain);
  await expect(page.locator('.message', { hasText: "couldn't start" })).toHaveCount(0);
  await closeApp(app);
});

test('a picture background fills the picture', async () => {
  const dir = await makeTempDir('takeone-bg-');
  const png = path.join(dir, 'red.png');
  execFileSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0xff0000:s=640x360', '-frames:v', '1', png]);
  process.env.TAKEONE_TEST_IMAGE = png;
  try {
    const { app, page } = await launchApp();
    await page.selectOption('#bg-mode', 'picture'); // no picture yet → the picker opens by itself
    await expect(page.locator('#bg-picture')).toHaveText('Change picture…');
    await expect.poll(async () => mostly(await grid(page), [255, 0, 0]), { timeout: 20_000 }).toBe(true);
    await closeApp(app);
  } finally {
    delete process.env.TAKEONE_TEST_IMAGE;
  }
});

test('a green-screen take records green', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false, background: { mode: 'green' } } });
  await expect.poll(() => page.evaluate(() => window.__takeOneTest.segmenterReady()), { timeout: 20_000 }).toBe(true);
  const result = await recordFor(page, 2000);
  expect(near(await readPixel(result.file, 1, 480, 270), [0, 255, 0], 50)).toBe(true);
  await closeApp(app);
});
