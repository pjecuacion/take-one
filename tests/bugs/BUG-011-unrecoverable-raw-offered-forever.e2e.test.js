/*
 * Purpose: BUG-011. A raw recording that can't be recovered must not be offered at every start.
 * Expected: the offer has a "Set aside" button that moves the raw into .unfinished\set-aside
 *   (nothing is deleted), and the next start offers nothing.
 * Related bug/lesson: BUG-011.
 * Preconditions: temp folders with a junk raw file in .unfinished.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, makeTempDir } from '../integration/helpers/launch.js';

test('Set aside moves the raw away and the offer stops', async () => {
  const outputDir = await makeTempDir('takeone-out-');
  const dataDir = await makeTempDir('takeone-data-');
  const unfinished = path.join(outputDir, '.unfinished');
  await fs.mkdir(unfinished, { recursive: true });
  await fs.writeFile(path.join(unfinished, 'old.raw.webm'), 'not a video');

  const first = await launchApp({ outputDir, dataDir });
  const offer = first.page.locator('.message', { hasText: 'unfinished recording' });
  await offer.getByRole('button', { name: 'Set aside' }).click();
  await expect(first.page.locator('.message', { hasText: 'Nothing was deleted' })).toBeVisible();
  expect(await fs.readdir(path.join(unfinished, 'set-aside'))).toEqual(['old.raw.webm']);
  await closeApp(first.app);

  const second = await launchApp({ outputDir, dataDir });
  await second.page.waitForTimeout(1000);
  await expect(second.page.locator('.message', { hasText: 'unfinished recording' })).toHaveCount(0);
  await closeApp(second.app);
});
