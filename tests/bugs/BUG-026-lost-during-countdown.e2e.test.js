/*
 * Purpose: BUG-026. If what you're recording goes away during the 3-2-1 countdown, the take
 *   doesn't start.
 * Expected: the screen (Screen + camera) or the camera (Camera mode) ending during the countdown
 *   → back to idle, no file, and the usual "choose a screen" / "no camera" message.
 * Related bug/lesson: BUG-026 (the take started anyway, recording nothing useful).
 * Preconditions: fake media with two fake cameras (the second plays the "Test screen"), temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';
import { listFiles } from '../integration/helpers/ui.js';

const TEST_SCREEN = { id: 'test:screen', name: 'Test screen' };

async function endDuringCountdown(page, trackGetter) {
  await page.keyboard.press('F9');
  await page.waitForFunction(() => window.__takeOneTest.phase() === 'countdown');
  await page.evaluate((getter) => {
    const track = window.__takeOneTest[getter]();
    track.stop();
    track.dispatchEvent(new Event('ended'));
  }, trackGetter);
}

test('the screen going away during the countdown stops the take from starting', async () => {
  const { app, page, outputDir } = await launchApp({ seedSettings: { countdown: true, source: 'screen+camera', screen: TEST_SCREEN } });
  await page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()), null, { timeout: 15_000 });
  await endDuringCountdown(page, 'screenTrack');
  await expect(page.locator('.message', { hasText: 'Choose what to record first' })).toBeVisible({ timeout: 8000 });
  expect(await page.evaluate(() => window.__takeOneTest.phase())).toBe('idle');
  expect(await listFiles(outputDir)).toEqual([]);
  await closeApp(app);
});

test('the camera going away during the countdown stops the take from starting', async () => {
  const { app, page, outputDir } = await launchApp({ seedSettings: { countdown: true } });
  await endDuringCountdown(page, 'cameraTrack');
  await expect(page.locator('.message', { hasText: 'No camera picture' })).toBeVisible({ timeout: 8000 });
  expect(await page.evaluate(() => window.__takeOneTest.phase())).toBe('idle');
  expect(await listFiles(outputDir)).toEqual([]);
  await closeApp(app);
});
