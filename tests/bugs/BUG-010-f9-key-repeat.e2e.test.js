/*
 * Purpose: BUG-010. Holding F9 down must not start and stop takes over and over.
 * Expected: an auto-repeated F9 keydown (repeat: true) does nothing; a normal F9 still starts a take.
 * Related bug/lesson: BUG-010.
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';
import { phase, waitForSaved } from '../integration/helpers/ui.js';

test('an auto-repeated F9 is ignored', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F9', repeat: true })));
  await page.waitForTimeout(800);
  expect(await phase(page)).toBe('idle');

  await page.keyboard.press('F9');
  await page.waitForFunction(() => window.__takeOneTest.phase() === 'recording');
  await page.waitForTimeout(500);
  await page.keyboard.press('F9');
  expect((await waitForSaved(page)).ok).toBe(true);
  await closeApp(app);
});
