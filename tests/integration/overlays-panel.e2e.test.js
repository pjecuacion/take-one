/*
 * Purpose: overlays can be added, hidden and kept per format, and the setup is remembered (R7–R14, R22).
 * Expected: "Box" adds a row and a red box in the middle of the picture; the eye hides it; 9:16
 *   has its own list; overlays and the mirror switch survive a restart; every add button works.
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';

const centrePixel = (page) => page.locator('#output').evaluate((c) => {
  const [r, g, b] = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data;
  return [r, g, b];
});
const near = (rgb, target, tolerance = 40) => rgb.every((v, i) => Math.abs(v - target[i]) <= tolerance);
const RED = [0xe1, 0x1d, 0x48];

test('adding a box shows it in Layers and on the picture; the eye hides it', async () => {
  const { app, page } = await launchApp();
  await page.click('#add-box');
  await expect(page.locator('.layer-row')).toHaveCount(1);
  await expect(page.locator('.layer-name')).toHaveText('Box 1');
  await expect.poll(async () => near(await centrePixel(page), RED)).toBe(true);
  await page.click('.layer-eye');
  await expect.poll(async () => near(await centrePixel(page), RED)).toBe(false);
  await closeApp(app);
});

test('9:16 has its own overlays', async () => {
  const { app, page } = await launchApp();
  await page.click('#add-star');
  await page.click('#format-portrait');
  await expect(page.locator('.layer-row')).toHaveCount(0);
  await page.click('#format-landscape');
  await expect(page.locator('.layer-row')).toHaveCount(1);
  await closeApp(app);
});

test('every add button adds an overlay', async () => {
  const { app, page } = await launchApp();
  const ids = ['#add-text', '#add-box', '#add-square', '#add-rounded', '#add-ellipse', '#add-triangle', '#add-star', '#add-arrow', '#add-laser'];
  for (const id of ids) await page.click(id);
  await expect(page.locator('.layer-row')).toHaveCount(ids.length);
  const types = await page.evaluate(() => window.__takeOneTest.getState().overlays.landscape.map((o) => o.type));
  expect(types).toEqual(['text', 'box', 'box', 'box', 'ellipse', 'triangle', 'star', 'arrow', 'laser']);
  await closeApp(app);
});

test('the setup is remembered after a restart', async () => {
  const first = await launchApp();
  await expect(first.page.locator('#mirror-toggle')).not.toBeChecked(); // off by default
  await first.page.click('#add-box');
  await first.page.check('#mirror-toggle');
  await closeApp(first.app);
  const second = await launchApp({ dataDir: first.dataDir, outputDir: first.outputDir });
  await expect(second.page.locator('.layer-row')).toHaveCount(1);
  await expect(second.page.locator('#mirror-toggle')).toBeChecked();
  await closeApp(second.app);
});
