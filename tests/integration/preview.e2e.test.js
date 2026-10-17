/*
 * Purpose: the live preview is the output canvas, and it keeps drawing while minimised.
 * Expected: the canvas is 1920×1080 and shows a picture; 9:16 makes it 1080×1920; frames keep
 *   coming while the window is minimised (the core risk from spec §3.2).
 * Related bug/lesson: LESSON-001.
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';

const canvasSize = (page) => page.locator('#output').evaluate((c) => [c.width, c.height]);

test('preview shows the camera at 1920×1080', async () => {
  const { app, page } = await launchApp();
  await expect.poll(() => page.evaluate(() => window.__takeOneTest.frameCount())).toBeGreaterThan(5);
  expect(await canvasSize(page)).toEqual([1920, 1080]);
  const colours = await page.locator('#output').evaluate((c) => {
    const ctx = c.getContext('2d');
    const seen = new Set();
    for (let x = 1; x <= 3; x += 1) {
      for (let y = 1; y <= 3; y += 1) seen.add(ctx.getImageData((c.width * x) / 4, (c.height * y) / 4, 1, 1).data.join(','));
    }
    return seen.size;
  });
  expect(colours).toBeGreaterThan(1);
  await closeApp(app);
});

test('9:16 makes the canvas 1080×1920', async () => {
  const { app, page } = await launchApp();
  await page.click('#format-portrait');
  await expect.poll(() => canvasSize(page)).toEqual([1080, 1920]);
  await closeApp(app);
});

test('frames keep coming while minimised', async () => {
  const { app, page } = await launchApp();
  await expect.poll(() => page.evaluate(() => window.__takeOneTest.frameCount())).toBeGreaterThan(5);
  const before = await page.evaluate(() => window.__takeOneTest.frameCount());
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].minimize());
  await new Promise((r) => setTimeout(r, 2000));
  const during = await page.evaluate(() => window.__takeOneTest.frameCount());
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].restore());
  expect(during - before).toBeGreaterThanOrEqual(45);
  await closeApp(app);
});
