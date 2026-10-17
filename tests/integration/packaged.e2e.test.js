/*
 * Purpose: the packaged app (what the installer ships) records and saves a good MP4.
 * Expected: dist/win-unpacked/Take One.exe starts, records 2 s, and the bundled ffmpeg is found
 *   inside app.asar.unpacked, so the take becomes an H.264 + AAC MP4.
 * Related bug/lesson: none.
 * Preconditions: `npm run dist` has been run; otherwise this test is skipped.
 */
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, ROOT } from './helpers/launch.js';
import { probeVideo } from './helpers/probe.js';
import { recordFor } from './helpers/ui.js';

const EXE = path.join(ROOT, 'dist', 'win-unpacked', 'Take One.exe');

test('the packaged app records a good MP4', async () => {
  test.skip(!fs.existsSync(EXE), 'Run `npm run dist` first to build dist/win-unpacked.');
  const { app, page } = await launchApp({ executablePath: EXE, seedSettings: { countdown: false } });
  const result = await recordFor(page, 2000);
  expect(result.ok).toBe(true);
  const info = await probeVideo(result.file);
  expect(info.video).toMatchObject({ codec: 'h264', width: 1920, height: 1080 });
  expect(info.audio).toMatchObject({ codec: 'aac' });
  await closeApp(app);
});
