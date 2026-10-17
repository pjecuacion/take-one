/*
 * Purpose: BUG-002. A camera that dies during a take must be reopened once the take is saved.
 * Expected: after the camera track ends mid-take, the take saves; then the app has a live camera
 *   track again and the preview keeps drawing new frames.
 * Related bug/lesson: BUG-002 (dead tracks were kept and never reopened after unlocking).
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';
import { startTake, waitForSaved } from '../integration/helpers/ui.js';

test('a camera that died during a take is reopened afterwards', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  await startTake(page);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const track = window.__takeOneTest.cameraTrack();
    track.stop(); // the device is gone…
    track.dispatchEvent(new Event('ended')); // …and the app is told so
  });
  expect((await waitForSaved(page)).ok).toBe(true);
  await expect.poll(() => page.evaluate(() => window.__takeOneTest.cameraTrack()?.readyState ?? 'none')).toBe('live');
  const before = await page.evaluate(() => window.__takeOneTest.frameCount());
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.__takeOneTest.frameCount())).toBeGreaterThan(before + 10);
  await closeApp(app);
});
