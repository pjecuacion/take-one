/*
 * Purpose: BUG-027. Choosing the same screen again opens it again.
 * Expected: after the recorded screen went away, picking it again in the picker brings it back.
 * Related bug/lesson: BUG-027 (the same pick changed no setting, so nothing happened).
 * Preconditions: fake media with two fake cameras (the second plays the "Test screen"), temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';

const TEST_SCREEN = { id: 'test:screen', name: 'Test screen' };
const screenReady = (page) => page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()), null, { timeout: 15_000 });

test('picking the same screen again after it went away opens it again', async () => {
  const { app, page } = await launchApp({ seedSettings: { source: 'screen+camera', screen: TEST_SCREEN } });
  await screenReady(page);
  await page.evaluate(() => {
    const track = window.__takeOneTest.screenTrack();
    track.stop();
    track.dispatchEvent(new Event('ended'));
  });
  await expect(page.locator('.message', { hasText: 'went away' }).first()).toBeVisible();
  await page.click('#screen-choose');
  await page.locator('.source-card[data-id="test:screen"]').click();
  await screenReady(page);
  await closeApp(app);
});
