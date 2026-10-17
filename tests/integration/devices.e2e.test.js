/*
 * Purpose: the app finds the camera and mic, shows a live level, and copes with a missing device.
 * Expected: fake devices appear in both dropdowns; the level bar moves; a saved camera that no
 *   longer exists falls back to another one with a "We switched" message (R1–R3, Review Focus 3).
 * Related bug/lesson: none.
 * Preconditions: fake media (Chromium's fake camera and beeping mic), temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';

test('fake camera and mic are listed, and the level bar moves', async () => {
  const { app, page } = await launchApp();
  await expect.poll(() => page.locator('#camera-select option').count()).toBeGreaterThan(0);
  await expect.poll(() => page.locator('#mic-select option').count()).toBeGreaterThan(0);
  await expect.poll(
    async () => parseFloat(await page.locator('#mic-level').evaluate((el) => el.style.width || '0')),
    { timeout: 8_000 },
  ).toBeGreaterThan(0);
  const saved = await page.evaluate(() => window.__takeOneTest.getState().camera);
  expect(saved.id).toBeTruthy();
  await closeApp(app);
});

test('a saved camera that is gone falls back with a message', async () => {
  const { app, page } = await launchApp({ seedSettings: { camera: { id: 'gone', label: 'Old Cam' } } });
  await expect(page.locator('.message', { hasText: 'We switched to another camera' })).toBeVisible();
  const saved = await page.evaluate(() => window.__takeOneTest.getState().camera);
  expect(saved.id).not.toBe('gone');
  await closeApp(app);
});
