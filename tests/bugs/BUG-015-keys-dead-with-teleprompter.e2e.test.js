/*
 * Purpose: BUG-015. F9 and F8 must work while the teleprompter window has the keyboard.
 * Expected: with the teleprompter focused, F9 starts the take and F9 again stops it; F8 closes
 *   the teleprompter.
 * Related bug/lesson: BUG-015 (the teleprompter took the focus and didn't know F8/F9).
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';
import { waitForSaved } from '../integration/helpers/ui.js';

test('F9 and F8 work from inside the teleprompter', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  const opened = app.waitForEvent('window');
  await page.keyboard.press('F8');
  const prompter = await opened;
  await prompter.waitForFunction(() => window.__prompterReady === true);
  await prompter.click('#script'); // the teleprompter now has the keyboard

  await prompter.keyboard.press('F9');
  await page.waitForFunction(() => window.__takeOneTest.phase() === 'recording');
  await prompter.waitForTimeout(800);
  await prompter.keyboard.press('F9');
  expect((await waitForSaved(page)).ok).toBe(true);

  const closed = prompter.waitForEvent('close');
  // F8 closes this very window, so the key press may report that its page went away: that's the point.
  await prompter.keyboard.press('F8').catch(() => {});
  await closed;
  expect(app.windows()).toHaveLength(1);
  await closeApp(app);
});
