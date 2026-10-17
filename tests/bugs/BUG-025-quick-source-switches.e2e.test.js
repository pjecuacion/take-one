/*
 * Purpose: BUG-025. Switching the Record source quickly ends in the source chosen last, and
 *   switching between the two screen modes doesn't restart the screen.
 * Expected: Screen + camera then Camera straight away leaves no screen captured (and Take One
 *   not hidden); Screen + camera ↔ Screen only keeps the same screen track.
 * Related bug/lesson: BUG-025 (a slow screen lookup finished after the switch back and won).
 * Preconditions: fake media with two fake cameras (the second plays the "Test screen"), temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';

const TEST_SCREEN = { id: 'test:screen', name: 'Test screen' };
const screenId = (page) => page.evaluate(() => window.__takeOneTest.screenTrack()?.id ?? null);
const screenReady = (page) => page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()), null, { timeout: 15_000 });
const protectedNow = (app) => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isContentProtected());

test('Screen + camera then Camera straight away leaves no screen captured', async () => {
  const { app, page } = await launchApp({ seedSettings: { source: 'camera', screen: TEST_SCREEN } });
  await page.evaluate(() => {
    document.querySelector('#source-screen-camera').click();
    document.querySelector('#source-camera').click();
  });
  await page.waitForTimeout(1500); // long enough for a stray screen to finish opening
  expect(await screenId(page)).toBeNull();
  expect(await protectedNow(app)).toBe(false);
  await closeApp(app);
});

test('switching between Screen + camera and Screen only keeps the same screen', async () => {
  const { app, page } = await launchApp({ seedSettings: { source: 'screen+camera', screen: TEST_SCREEN } });
  await screenReady(page);
  const before = await screenId(page);
  await page.click('#source-screen');
  await page.waitForTimeout(1000);
  expect(await screenId(page)).toBe(before);
  await page.click('#source-screen-camera');
  await page.waitForTimeout(1000);
  expect(await screenId(page)).toBe(before);
  await closeApp(app);
});
