/*
 * Purpose: BUG-023. If a script can't be opened, the teleprompter must say why.
 * Expected: opening a 3 MB file shows "too big" in the teleprompter's bar; the script is unchanged.
 * Related bug/lesson: BUG-023 (errors were swallowed, so nothing happened).
 * Preconditions: fake media, temp folders; TAKEONE_TEST_SCRIPT points at a 3 MB file so no dialog opens.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, makeTempDir } from '../integration/helpers/launch.js';

test('a too-big script shows a message', async () => {
  const dir = await makeTempDir('takeone-script-');
  const big = path.join(dir, 'huge.txt');
  await fs.writeFile(big, 'x'.repeat(3 * 1024 * 1024));
  process.env.TAKEONE_TEST_SCRIPT = big;
  try {
    const { app, page } = await launchApp();
    const opened = app.waitForEvent('window');
    await page.keyboard.press('F8');
    const prompter = await opened;
    await prompter.waitForFunction(() => window.__prompterReady === true);
    await prompter.click('#open');
    await expect(prompter.locator('#notice')).toContainText('too big');
    await closeApp(app);
  } finally {
    delete process.env.TAKEONE_TEST_SCRIPT;
  }
});
