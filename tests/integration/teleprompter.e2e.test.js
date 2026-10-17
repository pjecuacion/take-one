/*
 * Purpose: the floating teleprompter (R38).
 * Expected: F8 opens a second window called "Teleprompter"; a pasted script is saved; starting a
 *   take makes the script scroll and stopping it holds the position; F8 closes the window; the
 *   script is still there when it's opened again.
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';
import { startTake, waitForSaved } from './helpers/ui.js';

const SCRIPT = Array.from({ length: 80 }, (_, i) => `Line ${i + 1}: this is the script for today's video.`).join('\n');
const scrollTop = (prompter) => prompter.locator('#reader').evaluate((el) => el.scrollTop);

async function openPrompter(app, page) {
  const opened = app.waitForEvent('window');
  await page.keyboard.press('F8');
  const prompter = await opened;
  await prompter.waitForFunction(() => window.__prompterReady === true);
  return prompter;
}

test('F8 opens the teleprompter, it scrolls during a take and remembers the script', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  let prompter = await openPrompter(app, page);
  expect(await prompter.title()).toBe('Teleprompter');
  expect(app.windows()).toHaveLength(2);

  await prompter.fill('#script', SCRIPT); // an empty script opens in edit mode
  await prompter.click('#edit'); // Done
  await expect(prompter.locator('#text')).toContainText('Line 80');

  await page.bringToFront();
  await startTake(page);
  await prompter.waitForTimeout(1500);
  const during = await scrollTop(prompter);
  expect(during).toBeGreaterThan(10);
  await page.keyboard.press('F9');
  await waitForSaved(page);
  const held = await scrollTop(prompter);
  await prompter.waitForTimeout(800);
  expect(await scrollTop(prompter)).toBe(held);

  const closed = prompter.waitForEvent('close');
  await page.keyboard.press('F8');
  await closed;
  expect(app.windows()).toHaveLength(1);

  prompter = await openPrompter(app, page);
  await expect(prompter.locator('#text')).toContainText('Line 1:');
  await closeApp(app);
});
