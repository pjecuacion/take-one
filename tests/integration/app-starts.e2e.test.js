/*
 * Purpose: the app opens one secure window and refuses to run twice.
 * Expected: version from package.json in the title bar and the footer, no Node access in the
 *   page, and a second copy exits while the first keeps its single window (R29).
 * Related bug/lesson: none.
 * Preconditions: npm install done (Electron binary present). Uses fake media and temp folders.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, ROOT, runRawCopy } from './helpers/launch.js';

const { version } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

test('opens one window called Take One', async () => {
  const { app, page } = await launchApp();
  expect(await page.title()).toBe(`Take One ${version}`); // the title bar (R104)
  expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getTitle())).toBe(`Take One ${version}`);
  expect(app.windows()).toHaveLength(1);
  await expect(page.locator('#app-version')).toHaveText(version);
  await closeApp(app);
});

test('page has no Node access, only window.takeOne', async () => {
  const { app, page } = await launchApp();
  const result = await page.evaluate(() => ({
    require: typeof require,
    process: typeof process,
    api: typeof window.takeOne?.getInfo,
  }));
  expect(result).toEqual({ require: 'undefined', process: 'undefined', api: 'function' });
  await closeApp(app);
});

test('a second copy exits and leaves one window', async () => {
  const first = await launchApp();
  const code = await runRawCopy({ dataDir: first.dataDir, outputDir: first.outputDir });
  expect(code).toBe(0);
  expect(first.app.windows()).toHaveLength(1);
  await closeApp(first.app);
});
