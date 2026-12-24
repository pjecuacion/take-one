/*
 * Purpose: the camera look works in the real app, in the preview and in the video (R77–R80).
 * Expected: the graphics-card stage starts with no problem; a black-and-white filter makes the
 *   preview grey and the recorded take grey; an added all-red .cube LUT turns the preview red,
 *   shows under "My LUTs", survives a restart, and Remove takes it away. On a still, grainy
 *   skin-coloured picture (with a face given by the test): soft skin makes the face area much less
 *   grainy and face light makes it brighter, both leaving the corners alone; frames keep flowing.
 * Related bug/lesson: none.
 * Preconditions: fake media (the fake camera has colour but no face), temp folders, bundled ffmpeg;
 *   TAKEONE_TEST_LUT for the LUT file; TAKEONE_FAKE_VIDEO for the still skin picture.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, makeTempDir } from './helpers/launch.js';
import { near, readPixel } from './helpers/frames.js';
import { pickLook, recordFor } from './helpers/ui.js';

const RED_CUBE = `TITLE "All red"\nLUT_3D_SIZE 2\n${'1 0 0\n'.repeat(8)}`;

/** Average colour of a box on the preview: x, y, w, h as fractions. */
const average = (page, [x, y, w, h]) => page.locator('#output').evaluate((c, box) => {
  const d = c.getContext('2d').getImageData(c.width * box[0], c.height * box[1], c.width * box[2], c.height * box[3]).data;
  const sum = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k += 1) sum[k] += d[i + k];
  return sum.map((v) => v / (d.length / 4));
}, [x, y, w, h]);
const WHOLE = [0.05, 0.05, 0.9, 0.9];
const greyish = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) < 6;
const noProblem = (page) => page.evaluate(() => window.__takeOneTest.cameraLookProblem());

test('a black-and-white filter makes the preview and the take grey', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  await expect.poll(async () => greyish(await average(page, WHOLE))).toBe(false); // the fake camera has colour
  await pickLook(page, 'mono', 'mono-film');
  await expect.poll(async () => greyish(await average(page, WHOLE))).toBe(true);
  expect(await noProblem(page)).toBeNull();
  await expect(page.locator('#filter-strength-row')).toBeVisible();

  const result = await recordFor(page, 2000);
  const [r, g, b] = await readPixel(result.file, 1, 480, 270);
  expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(12); // video compression adds a little colour
  await closeApp(app);
});

test('your own LUT file: add it, it stays after a restart, remove it', async () => {
  const dir = await makeTempDir('takeone-lut-');
  const cube = path.join(dir, 'All red.cube');
  await fs.writeFile(cube, RED_CUBE);
  process.env.TAKEONE_TEST_LUT = cube;
  try {
    const first = await launchApp();
    await first.page.click('#lut-add');
    await expect(first.page.locator('#colour-filter')).toHaveText('All red');
    await expect.poll(async () => near(await average(first.page, WHOLE), [255, 0, 0], 10)).toBe(true);
    await closeApp(first.app);

    const again = await launchApp({ dataDir: first.dataDir });
    await expect.poll(async () => near(await average(again.page, WHOLE), [255, 0, 0], 10)).toBe(true);
    await again.page.click('#colour-filter');
    await expect(again.page.locator('.look-tile.active')).toHaveText(/All red/); // it opens at My LUTs
    await again.page.click('#lut-remove');
    await expect(again.page.locator('#colour-filter')).toHaveText('No filter');
    await expect(again.page.locator('[data-group="mine"]')).toHaveCount(0);
    await expect.poll(async () => near(await average(again.page, WHOLE), [255, 0, 0], 10)).toBe(false);
    await closeApp(again.app);
  } finally {
    delete process.env.TAKEONE_TEST_LUT;
  }
});

/** Spread of brightness in a box (how grainy it looks). */
const spread = (page, [x, y, w, h]) => page.locator('#output').evaluate((c, box) => {
  const d = c.getContext('2d').getImageData(c.width * box[0], c.height * box[1], c.width * box[2], c.height * box[3]).data;
  const lums = [];
  for (let i = 0; i < d.length; i += 4) lums.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]);
  const mean = lums.reduce((a, v) => a + v, 0) / lums.length;
  return Math.sqrt(lums.reduce((a, v) => a + (v - mean) ** 2, 0) / lums.length);
}, [x, y, w, h]);
const total = (rgb) => rgb[0] + rgb[1] + rgb[2];

test.describe('on a still, grainy skin-coloured camera picture', () => {
  const FACE = [0.42, 0.32, 0.16, 0.2];
  const CORNER = [0.0, 0.0, 0.1, 0.1];
  let session;

  test.beforeEach(async () => {
    const dir = await makeTempDir('takeone-skin-');
    const video = path.join(dir, 'skin.y4m');
    // The same noise every frame (no "t" flag), so before/after is a fair comparison.
    execFileSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0xd29a7c:s=640x360:r=30',
      '-vf', 'noise=alls=30:allf=u', '-frames:v', '30', '-pix_fmt', 'yuv420p', video]);
    process.env.TAKEONE_FAKE_VIDEO = video;
    session = await launchApp();
    await session.page.evaluate(() => window.__takeOneTest.forceFace({ cx: 0.5, cy: 0.4, size: 0.35 }));
  });

  test.afterEach(async () => {
    delete process.env.TAKEONE_FAKE_VIDEO;
    await closeApp(session.app);
  });

  test('soft skin smooths the face area and leaves the corners alone', async () => {
    const { page } = session;
    const before = { face: await spread(page, FACE), corner: await spread(page, CORNER) };
    expect(before.face).toBeGreaterThan(6); // the picture really is grainy
    await page.click('#soft-strong');
    await expect(page.locator('#soft-strong')).toHaveClass(/active/);
    await expect.poll(() => spread(page, FACE)).toBeLessThan(before.face * 0.6);
    expect(await spread(page, CORNER)).toBeGreaterThan(before.corner * 0.85);
    expect(await noProblem(page)).toBeNull();
    const frames = await page.evaluate(() => window.__takeOneTest.frameCount());
    await expect.poll(() => page.evaluate(() => window.__takeOneTest.frameCount())).toBeGreaterThan(frames + 20);
  });

  test('face light brightens the face area and leaves the corners alone', async () => {
    const { page } = session;
    const before = { face: total(await average(page, FACE)), corner: total(await average(page, CORNER)) };
    await page.locator('#face-light').evaluate((el) => {
      el.value = '1';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await expect.poll(async () => total(await average(page, FACE)) - before.face).toBeGreaterThan(60);
    expect(Math.abs(total(await average(page, CORNER)) - before.corner)).toBeLessThan(6);
    await expect(page.locator('#camera-look-status')).toBeHidden(); // a face is known
  });
});
