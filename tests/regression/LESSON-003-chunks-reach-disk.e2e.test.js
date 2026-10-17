/*
 * Purpose: guard LESSON-003. Recording data must reach disk while recording, not only at Stop.
 * Expected: after 3 s of recording, the raw file in .unfinished is bigger than 100 KB.
 * Related bug/lesson: LESSON-003.
 * Preconditions: fake media, temp folders.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';
import { listUnfinished, startTake, waitForSaved } from '../integration/helpers/ui.js';

test('the raw file grows while recording', async () => {
  const { app, page, outputDir } = await launchApp({ seedSettings: { countdown: false } });
  await startTake(page);
  await page.waitForTimeout(3000);
  const [raw] = await listUnfinished(outputDir);
  const { size } = await fs.stat(path.join(outputDir, '.unfinished', raw));
  expect(size).toBeGreaterThan(100_000);
  await page.keyboard.press('F9');
  expect((await waitForSaved(page)).ok).toBe(true);
  await closeApp(app);
});
