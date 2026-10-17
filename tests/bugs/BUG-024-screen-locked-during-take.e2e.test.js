/*
 * Purpose: BUG-024. Nothing can change the recorded screen during a take (R47).
 * Expected:
 *   - pressing Record with the picker open closes the picker and keeps the same screen;
 *   - a screen that is still opening when Record is pressed is waited for, so the take watches
 *     the screen it really records (it ending stops and saves the take);
 *   - once a screen opens, the old "Choose what to record first" message goes away.
 * Related bug/lesson: BUG-024 (a swap mid-take lost computer sound and the went-away stop).
 * Preconditions: fake media with two fake cameras (the second plays the "Test screen"), temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';
import { startTake, waitForSaved } from '../integration/helpers/ui.js';

const TEST_SCREEN = { id: 'test:screen', name: 'Test screen' };
const IN_SCREEN_MODE = { countdown: false, source: 'screen+camera', screen: TEST_SCREEN };
const screenId = (page) => page.evaluate(() => window.__takeOneTest.screenTrack()?.id ?? null);
const screenReady = (page) => page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()), null, { timeout: 15_000 });
const endScreen = (page) => page.evaluate(() => {
  const track = window.__takeOneTest.screenTrack();
  track.stop();
  track.dispatchEvent(new Event('ended'));
});

test('Record with the picker open closes it and keeps the screen', async () => {
  const { app, page } = await launchApp({ seedSettings: IN_SCREEN_MODE });
  await screenReady(page);
  const before = await screenId(page);
  await page.click('#screen-choose');
  await expect(page.locator('.source-card').first()).toBeVisible();
  await startTake(page);
  await expect(page.locator('#screen-picker')).toBeHidden();
  await page.waitForTimeout(500);
  expect(await screenId(page)).toBe(before);
  await page.keyboard.press('F9');
  expect((await waitForSaved(page)).ok).toBe(true);
  await closeApp(app);
});

test('a screen still opening when Record is pressed is the one the take watches', async () => {
  const { app, page } = await launchApp({ seedSettings: IN_SCREEN_MODE });
  await screenReady(page);
  // Press F9 and, while its checks run, untick computer sound (the screen reopens without it).
  await page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F9' }));
    document.querySelector('#screen-sound').click();
  });
  await page.waitForFunction(() => document.querySelector('#timer').classList.contains('live'), null, { timeout: 15_000 });
  await page.waitForTimeout(1000); // let any reopening finish
  await endScreen(page);
  expect((await waitForSaved(page, 10_000)).ok).toBe(true);
  await expect(page.locator('.message', { hasText: 'went away' }).first()).toBeVisible();
  await closeApp(app);
});

test('choosing a screen clears the "Choose what to record first" message', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false, source: 'screen+camera' } });
  await page.locator('.message', { hasText: 'Choose what to record' }).first().waitFor();
  await page.keyboard.press('F9');
  await expect(page.locator('.message', { hasText: 'Choose what to record first' })).toBeVisible();
  await page.click('#screen-choose');
  await page.locator('.source-card[data-id="test:screen"]').click();
  await screenReady(page);
  await expect(page.locator('.message', { hasText: 'Choose what to record' })).toHaveCount(0);
  await closeApp(app);
});
