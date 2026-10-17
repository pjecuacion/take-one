/*
 * Purpose: switching on auto-frame loads the bundled face finder (MediaPipe, offline) without
 *   breaking the preview.
 * Expected: the status says "Looking for a face…" (the fake camera has no face), no error banner
 *   appears, the picture zooms to 1.3, and frames keep coming. Following a real face is checked
 *   by hand (docs/manual-test-checklist.md).
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders, @mediapipe/tasks-vision installed, assets/models present.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';

test('auto-frame starts and the preview keeps running', async () => {
  const { app, page } = await launchApp();
  await page.check('#autoframe-toggle');
  await expect(page.locator('#autoframe-status')).toHaveText('Looking for a face…');
  const before = await page.evaluate(() => window.__takeOneTest.frameCount());
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => window.__takeOneTest.frameCount())).toBeGreaterThan(before + 30);
  await expect(page.locator('.message', { hasText: "Auto-frame couldn't start" })).toHaveCount(0);
  await expect(page.locator('#autoframe-toggle')).toBeEnabled();
  const { framing } = await page.evaluate(() => window.__takeOneTest.autoFrame());
  expect(framing.zoom).toBe(1.3);
  await closeApp(app);
});
