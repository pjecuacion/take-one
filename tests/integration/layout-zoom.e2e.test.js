/*
 * Purpose: Side by side and Bubble each remember their own zoom and position (0.19.0, R112-R114).
 *   Ctrl + the mouse wheel over your picture zooms it (R115).
 * Expected: zoom and drag differently in each; switching brings each back; Reset
 *   in one leaves the other; everything is there after closing and opening Take One.
 * Related bug/lesson: none.
 * Preconditions: fake media; the camera is swapped for one with a red, a green and a blue third.
 */
import { test, expect } from '@playwright/test';
import { dragOn, shown, useColourCamera } from './helpers/colour-camera.js';
import { closeApp, launchApp } from './helpers/launch.js';

const SIDE = { x: 1664, y: 540 };
const BUBBLE = { x: 1440, y: 540 };
const seedSettings = {
  countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' },
  layout: { mode: 'side' }, screenBubblePlace: { landscape: { cx: 0.75, cy: 0.5, size: 0.4 } },
};
const get = (page) => page.evaluate(() => window.__takeOneTest.getState());
const zoom = (page) => page.locator('#zoom');

/** Ctrl + the wheel over a point of the preview; up (below 0) zooms in. */
async function ctrlScroll(page, at, deltaY) {
  const box = await page.locator('#edit-layer').boundingBox();
  await page.mouse.move(box.x + (at.x * box.width) / 1920, box.y + (at.y * box.width) / 1920);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, deltaY);
  await page.keyboard.up('Control');
}

test('Ctrl+scroll zooms only the layout you are in, and not the app itself', async () => {
  const { app, page } = await launchApp({ seedSettings });
  await useColourCamera(page, SIDE);
  const width = await page.evaluate(() => window.innerWidth);
  await ctrlScroll(page, SIDE, -500);
  await expect(zoom(page)).toHaveValue('1.5');
  await page.mouse.wheel(0, -300); // without Ctrl nothing happens
  await page.click('#layout-bubble');
  await expect(zoom(page)).toHaveValue('1');
  await ctrlScroll(page, BUBBLE, -1000);
  await expect(zoom(page)).toHaveValue('2');
  await ctrlScroll(page, BUBBLE, 300);
  await expect(zoom(page)).toHaveValue('1.7');
  expect((await get(page)).screenBubblePlace.landscape).toEqual(seedSettings.screenBubblePlace.landscape);
  await page.click('#layout-side');
  await expect(zoom(page)).toHaveValue('1.5');
  expect(await page.evaluate(() => window.innerWidth)).toBe(width);
  await closeApp(app);
});

test('each layout comes back with its own zoom and position, also after a restart', async () => {
  const { app, page, dataDir, outputDir } = await launchApp({ seedSettings });
  await useColourCamera(page, SIDE);
  await zoom(page).fill('1.5');
  await dragOn(page, -900, SIDE);
  await expect.poll(() => shown(page, SIDE)).toBe('blue');

  await page.click('#layout-bubble');
  await zoom(page).fill('2');
  await page.keyboard.down('Control');
  for (let i = 0; i < 3; i += 1) await dragOn(page, 350, BUBBLE);
  await page.keyboard.up('Control');
  await expect.poll(() => shown(page, BUBBLE)).toBe('red');

  await page.click('#layout-side');
  await expect(zoom(page)).toHaveValue('1.5');
  await expect.poll(() => shown(page, SIDE)).toBe('blue');
  await page.click('#layout-camera');
  await expect(zoom(page)).toHaveValue('1');
  const saved = await get(page);
  await closeApp(app);

  const again = await launchApp({ dataDir, outputDir });
  const now = await get(again.page);
  expect(now.layout.spot).toEqual(saved.layout.spot);
  expect(now.bubble.spot).toEqual(saved.bubble.spot);
  await again.page.click('#layout-bubble');
  await expect(zoom(again.page)).toHaveValue('2');
  await again.page.click('#framing-reset');
  await expect(zoom(again.page)).toHaveValue('1');
  await again.page.click('#layout-side');
  await expect(zoom(again.page)).toHaveValue('1.5');
  await closeApp(again.app);
});
