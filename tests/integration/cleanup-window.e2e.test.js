/*
 * Purpose: the "Take One Enhance" window in the real app (R59–R64, R67); it was "Take One
 *   Clean-up" before 0.9.0. The AI voice model is the stand-in (TAKEONE_FAKE_ENHANCER).
 * Expected:
 *   - `--clean-up <file>` (what the shortcut and Send to do) opens only the Enhance window: the
 *     recorder page never loads, so the camera and mic stay free. Pro mic (AI) is the default; the
 *     file is enhanced and saved next to it with Show in folder and Play.
 *   - Send to while it's open adds the files to the same window, and they're cleaned one by one;
 *     a file it can't clean is listed with the reason.
 *   - Choose files… works; a file it can't clean is listed with the reason.
 *   - The choice of mode is remembered (Pro mic first, then Has music).
 *   - The clean-up shortcut while Take One is open adds the clean-up window.
 *   - Take One's "Enhance a phone video or file…" button opens it, once (R66, 0.8.0).
 *   - Closing the window halfway stops and leaves no half-made file.
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders; test files made with the bundled ffmpeg.
 */
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, launchCleanUp, makeTempDir, runRawCopy } from './helpers/launch.js';
import { makePhoneVideo, makeSoundFile } from './helpers/phone-clips.js';

const pageUrls = (app) => app.evaluate(({ webContents }) => webContents.getAllWebContents().map((w) => w.getURL()));
const DONE = { timeout: 30_000 };

test('--clean-up <file> opens only the Enhance window and enhances the file', async () => {
  const folder = await makeTempDir('takeone-phone-');
  const input = await makePhoneVideo(path.join(folder, 'phone video.mp4'), { rotate: 90 });
  const { app, win } = await launchCleanUp({ files: [input] });
  expect(await win.title()).toBe('Take One Enhance');

  const row = win.locator('.row');
  await expect(row).toHaveAttribute('data-state', 'done', DONE);
  await expect(row.locator('.status')).toHaveText('Saved as phone video (enhanced).mp4');
  await expect(row.getByRole('button', { name: 'Show in folder' })).toBeVisible();
  await expect(row.getByRole('button', { name: 'Play' })).toBeVisible();
  expect(existsSync(path.join(folder, 'phone video (enhanced).mp4'))).toBe(true);
  expect(app.windows()).toHaveLength(1);
  expect((await pageUrls(app)).every((url) => url.includes('/cleanup/'))).toBe(true);
  await closeApp(app);
});

test('Send to while it is open adds the files to the same window', async () => {
  const folder = await makeTempDir('takeone-phone-');
  const first = await launchCleanUp();
  await expect(first.win.locator('#empty')).toBeVisible();
  const a = await makePhoneVideo(path.join(folder, 'a.mp4'));
  const b = await makeSoundFile(path.join(folder, 'b.wav'));
  const notes = path.join(folder, 'notes.txt');
  await fs.writeFile(notes, 'not a video');
  expect(await runRawCopy(first, 10_000, ['--clean-up', a, b, notes])).toBe(0); // hands over and quits
  await expect(first.win.locator('.row[data-state="done"]')).toHaveCount(2, DONE);
  await expect(first.win.locator('.row[data-state="failed"] .status')).toHaveText(/only enhance videos and sound files/);
  expect((await fs.readdir(folder)).sort()).toEqual(['a (enhanced).mp4', 'a.mp4', 'b (enhanced).m4a', 'b.wav', 'notes.txt']);
  expect(first.app.windows()).toHaveLength(1);
  await closeApp(first.app);
});

test('Choose files…, a file it cannot clean, and the remembered choice', async () => {
  const folder = await makeTempDir('takeone-phone-');
  const memo = await makeSoundFile(path.join(folder, 'memo.m4a'), { kind: 'aac' });
  const notes = path.join(folder, 'notes.txt');
  await fs.writeFile(notes, 'not a video');
  const env = { TAKEONE_TEST_CLEANUP_FILES: [memo, notes].join(path.delimiter) };
  const { app, win, dataDir } = await launchCleanUp({ env });
  await expect(win.locator('#mode-studio')).toBeChecked();
  await win.check('#mode-loudness');

  await win.click('#choose');
  await expect(win.locator('.row[data-state="done"]')).toHaveCount(1, DONE);
  await expect(win.locator('.row[data-state="failed"] .status'))
    .toHaveText('Not enhanced: Take One can only enhance videos and sound files.');
  await closeApp(app);

  const again = await launchCleanUp({ dataDir });
  await expect(again.win.locator('#mode-loudness')).toBeChecked();
  await closeApp(again.app);
});

test('the Enhance shortcut while Take One is open adds the Enhance window', async () => {
  const first = await launchApp();
  const opened = first.app.waitForEvent('window');
  expect(await runRawCopy(first, 10_000, ['--clean-up'])).toBe(0);
  const win = await opened;
  await win.waitForFunction(() => window.__cleanUpReady === true);
  expect(await win.title()).toBe('Take One Enhance');
  expect(first.app.windows()).toHaveLength(2);
  await closeApp(first.app);
});

test("Take One's button opens the Enhance window, and only one (0.8.0)", async () => {
  const { app, page } = await launchApp();
  const opened = app.waitForEvent('window');
  await page.click('#cleanup-btn');
  const win = await opened;
  await win.waitForFunction(() => window.__cleanUpReady === true);
  expect(await win.title()).toBe('Take One Enhance');
  await page.click('#cleanup-btn'); // again: brings the same window forward
  await page.waitForTimeout(500);
  expect(app.windows()).toHaveLength(2);
  await closeApp(app);
});

test('closing the window halfway stops and leaves no half-made file', async () => {
  const folder = await makeTempDir('takeone-phone-');
  const input = await makeSoundFile(path.join(folder, 'long.m4a'), { kind: 'aac', seconds: 600 });
  const { app, win } = await launchCleanUp({ files: [input] });
  await expect(win.locator('.row .status')).toHaveText(/Enhancing… 9\d%/, DONE); // writing the copy
  await closeApp(app);
  expect(await fs.readdir(folder)).toEqual(['long.m4a']);
});
