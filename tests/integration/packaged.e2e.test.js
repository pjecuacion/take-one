/*
 * Purpose: the packaged app (what the installer ships) records and saves a good MP4.
 * Expected: dist/win-unpacked/Take One.exe starts, records 2 s, and the bundled ffmpeg is found
 *   inside app.asar.unpacked, so the take becomes an H.264 + AAC MP4; auto-frame's MediaPipe
 *   files and face model, and the background cut-out model, load from inside the asar; a
 *   Screen + camera take (0.3.0) records too; --teleprompter opens only the teleprompter (0.5.0);
 *   the voice clean-up runs, not just its plain fallback (0.6.0); --clean-up <file> cleans a
 *   phone video with the bundled ffmpeg (0.7.0).
 * Related bug/lesson: none.
 * Preconditions: `npm run dist` has been run; otherwise this test is skipped.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, launchCleanUp, launchPrompterOnly, makeTempDir, ROOT } from './helpers/launch.js';
import { makePhoneVideo } from './helpers/phone-clips.js';
import { probeVideo } from './helpers/probe.js';
import { recordFor } from './helpers/ui.js';

// TAKEONE_PACKAGED_EXE can point at an installed copy instead of the build folder.
const EXE = process.env.TAKEONE_PACKAGED_EXE || path.join(ROOT, 'dist', 'win-unpacked', 'Take One.exe');

test('the packaged app records a good MP4, with the voice clean-up (0.6.0)', async () => {
  test.skip(!fs.existsSync(EXE), 'Run `npm run dist` first to build dist/win-unpacked.');
  const { app, page } = await launchApp({ executablePath: EXE, seedSettings: { countdown: false } });
  const result = await recordFor(page, 2000);
  expect(result).toMatchObject({ ok: true, voiceCleanUp: 'done' });
  const info = await probeVideo(result.file);
  expect(info.video).toMatchObject({ codec: 'h264', width: 1920, height: 1080 });
  expect(info.audio).toMatchObject({ codec: 'aac' });
  await closeApp(app);
});

test('a Screen + camera take works in the packaged app', async () => {
  test.skip(!fs.existsSync(EXE), 'Run `npm run dist` first to build dist/win-unpacked.');
  const screen = { id: 'test:screen', name: 'Test screen' };
  const { app, page } = await launchApp({
    executablePath: EXE, seedSettings: { countdown: false, source: 'screen+camera', screen },
  });
  await page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()), null, { timeout: 15_000 });
  const result = await recordFor(page, 2000);
  const info = await probeVideo(result.file);
  expect(info.video).toMatchObject({ codec: 'h264', width: 1920, height: 1080 });
  expect(info.audio).toMatchObject({ codec: 'aac' });
  await closeApp(app);
});

test('green screen works in the packaged app (the cut-out model loads from the asar)', async () => {
  test.skip(!fs.existsSync(EXE), 'Run `npm run dist` first to build dist/win-unpacked.');
  const { app, page } = await launchApp({ executablePath: EXE });
  await page.selectOption('#bg-mode', 'green');
  await expect.poll(() => page.evaluate(() => window.__takeOneTest.segmenterReady()), { timeout: 20_000 }).toBe(true);
  const green = await page.locator('#output').evaluate((c) => {
    const [r, g, b] = c.getContext('2d').getImageData(40, 40, 1, 1).data;
    return r < 60 && g > 200 && b < 60;
  });
  expect(green).toBe(true);
  await closeApp(app);
});

test('auto-frame starts in the packaged app (MediaPipe and model load from the asar)', async () => {
  test.skip(!fs.existsSync(EXE), 'Run `npm run dist` first to build dist/win-unpacked.');
  const { app, page } = await launchApp({ executablePath: EXE });
  await page.check('#autoframe-toggle');
  await expect(page.locator('#autoframe-status')).toHaveText('Looking for a face…');
  await page.waitForTimeout(2000);
  await expect(page.locator('.message', { hasText: "Auto-frame couldn't start" })).toHaveCount(0);
  await expect(page.locator('#autoframe-toggle')).toBeChecked();
  await closeApp(app);
});

test('the packaged app starts as just the teleprompter with --teleprompter (0.5.0)', async () => {
  test.skip(!fs.existsSync(EXE), 'Run `npm run dist` first to build dist/win-unpacked.');
  const { app, prompter } = await launchPrompterOnly({ executablePath: EXE });
  expect(await prompter.title()).toBe('Teleprompter');
  await prompter.waitForTimeout(1500);
  expect(app.windows()).toHaveLength(1);
  await closeApp(app);
});

test('the packaged app cleans up a phone video with --clean-up (0.7.0)', async () => {
  test.skip(!fs.existsSync(EXE), 'Run `npm run dist` first to build dist/win-unpacked.');
  const folder = await makeTempDir('takeone-phone-');
  const input = await makePhoneVideo(path.join(folder, 'phone.mp4'), { rotate: 90 });
  const { app, win } = await launchCleanUp({ executablePath: EXE, files: [input] });
  await expect(win.locator('.row')).toHaveAttribute('data-state', 'done', { timeout: 30_000 });
  const info = await probeVideo(path.join(folder, 'phone (clean).mp4'));
  expect(info.video).toMatchObject({ codec: 'h264' });
  expect(info.audio).toMatchObject({ codec: 'aac' });
  await closeApp(app);
});
