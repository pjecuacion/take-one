/*
 * Purpose: the teleprompter on its own, started by the "Take One Teleprompter" shortcut (R52).
 * Expected: with --teleprompter only the teleprompter window opens; the recorder page never loads,
 *   so the camera and mic stay free; the window is hidden from capture and has the keyboard;
 *   Space scrolls the script; closing it ends the app. Starting Take One while it's open adds the
 *   recorder window; the shortcut while Take One is open opens Take One's teleprompter.
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, launchPrompterOnly, runRawCopy } from './helpers/launch.js';

const SCRIPT = Array.from({ length: 80 }, (_, i) => `Line ${i + 1}: today's script.`).join('\n');
const scrollTop = (prompter) => prompter.locator('#reader').evaluate((el) => el.scrollTop);
const pageUrls = (app) => app.evaluate(({ webContents }) => webContents.getAllWebContents().map((w) => w.getURL()));
const firstWindow = (app, method) => app.evaluate(
  ({ BrowserWindow }, name) => BrowserWindow.getAllWindows()[0][name](),
  method,
);

test('--teleprompter opens only the teleprompter, and closing it ends the app', async () => {
  const { app, prompter } = await launchPrompterOnly();
  expect(await prompter.title()).toBe('Teleprompter');
  await prompter.waitForTimeout(1500); // a recorder window would have opened by now
  expect(app.windows()).toHaveLength(1);
  expect((await pageUrls(app)).every((url) => url.includes('/prompter/'))).toBe(true);
  expect(await firstWindow(app, 'isContentProtected')).toBe(true);
  expect(await firstWindow(app, 'isVisible')).toBe(true);
  await expect.poll(() => firstWindow(app, 'isFocused')).toBe(true);

  await prompter.fill('#script', SCRIPT); // an empty script opens in edit mode
  await prompter.click('#edit'); // Done
  await prompter.keyboard.press('Space');
  await expect.poll(() => scrollTop(prompter), { timeout: 5000 }).toBeGreaterThan(10);
  await prompter.keyboard.press('Space');

  const exited = new Promise((resolve) => app.process().once('exit', resolve));
  await prompter.click('#close');
  await exited;
});

test('starting Take One while the teleprompter is open adds the recorder window', async () => {
  const first = await launchPrompterOnly();
  const opened = first.app.waitForEvent('window');
  expect(await runRawCopy(first)).toBe(0); // the second copy hands over and quits
  const page = await opened;
  await page.waitForFunction(() => window.__takeOneReady === true, null, { timeout: 30_000 });
  expect(first.app.windows()).toHaveLength(2);
  await closeApp(first.app);
});

test('the teleprompter shortcut while Take One is open opens its teleprompter', async () => {
  const first = await launchApp();
  const opened = first.app.waitForEvent('window');
  expect(await runRawCopy(first, 10_000, ['--teleprompter'])).toBe(0);
  const prompter = await opened;
  await prompter.waitForFunction(() => window.__prompterReady === true);
  expect(await prompter.title()).toBe('Teleprompter');
  expect(first.app.windows()).toHaveLength(2);
  await closeApp(first.app);
});
