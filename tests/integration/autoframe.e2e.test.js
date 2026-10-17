/*
 * Purpose: switching on auto-frame loads the bundled face finder (MediaPipe, offline) without
 *   breaking the preview, and its Follow choice (Calm / Normal / Quick) works.
 * Expected: the status says "Looking for a face…" (the fake camera has no face), no error banner
 *   appears, the picture zooms to 1.3, and frames keep coming. The Follow choice shows only with
 *   auto-frame on, starts on Calm, and is remembered after a restart. Following a real face is
 *   checked by hand (docs/manual-test-checklist.md); how it follows is unit-tested (follow.js).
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

test('the Follow choice shows with auto-frame, starts on Calm and is remembered (R51)', async () => {
  const first = await launchApp();
  const { page } = first;
  await expect(page.locator('#autoframe-follow')).toBeHidden();
  await page.check('#autoframe-toggle');
  await expect(page.locator('#autoframe-follow')).toBeVisible();
  await expect(page.locator('#follow-calm')).toHaveClass(/active/);
  await page.click('#follow-quick');
  await expect(page.locator('#follow-quick')).toHaveClass(/active/);
  await expect(page.locator('#follow-calm')).not.toHaveClass(/active/);
  await closeApp(first.app);

  const again = await launchApp({ dataDir: first.dataDir, outputDir: first.outputDir });
  expect(await again.page.evaluate(() => window.__takeOneTest.getState().autoFrameFollow)).toBe('quick');
  await expect(again.page.locator('#follow-quick')).toHaveClass(/active/);
  await again.page.uncheck('#autoframe-toggle');
  await expect(again.page.locator('#autoframe-follow')).toBeHidden();
  await closeApp(again.app);
});
