/*
 * Purpose: BUG-021. A script typed into the teleprompter must be kept even if the window is
 *   closed straight away.
 * Expected: paste a script, click ✕ at once, reopen: the script is there.
 * Related bug/lesson: BUG-021 (saving waited 400 ms and nothing saved on close).
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';

async function openPrompter(app, page) {
  const opened = app.waitForEvent('window');
  await page.keyboard.press('F8');
  const prompter = await opened;
  await prompter.waitForFunction(() => window.__prompterReady === true);
  return prompter;
}

test('a script survives an immediate close', async () => {
  const { app, page } = await launchApp();
  let prompter = await openPrompter(app, page);
  await prompter.fill('#script', 'Remember me, please.');
  const closed = prompter.waitForEvent('close');
  await prompter.click('#close').catch(() => {}); // the click closes its own window
  await closed;
  prompter = await openPrompter(app, page);
  await expect(prompter.locator('#text')).toHaveText('Remember me, please.');
  await closeApp(app);
});
