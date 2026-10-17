/*
 * Purpose: BUG-004. Closing the window while a recovered take is being tidied must not cut the MP4.
 * Expected: the app waits for the tidy-up, so after it exits there is one good MP4 of the full
 *   length and the raw file is gone.
 * Related bug/lesson: BUG-004 (with no window-all-closed listener, Electron quit straight away).
 * Preconditions: temp folders; a 30 s VP9 raw made with the bundled ffmpeg (VP9 forces a full
 *   re-encode, so the tidy-up is still running when the window closes).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { launchApp, makeTempDir } from '../integration/helpers/launch.js';
import { makeClip } from '../integration/helpers/clips.js';
import { probeVideo } from '../integration/helpers/probe.js';
import { listFiles, listUnfinished } from '../integration/helpers/ui.js';

test('closing right after Recover still finishes the MP4', async () => {
  const outputDir = await makeTempDir('takeone-out-');
  const raw = path.join(outputDir, '.unfinished', '2026-10-17 10-00-00.raw.webm');
  await fs.mkdir(path.dirname(raw), { recursive: true });
  await makeClip(raw, { kind: 'vp9-opus', seconds: 30, size: '960x540' });

  const { app, page } = await launchApp({ outputDir });
  await page.locator('.message', { hasText: 'unfinished recording' }).getByRole('button', { name: 'Recover' }).click();
  // Close as soon as ffmpeg has started writing the MP4, i.e. mid tidy-up.
  await expect.poll(() => listFiles(outputDir), { intervals: [50] }).toEqual(['2026-10-17 10-00-00.mp4']);
  const exited = new Promise((resolve) => app.process().once('exit', resolve));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await exited;

  expect(await listFiles(outputDir)).toEqual(['2026-10-17 10-00-00.mp4']);
  const info = await probeVideo(path.join(outputDir, '2026-10-17 10-00-00.mp4'));
  expect(info.video).toMatchObject({ codec: 'h264' });
  expect(info.durationSec).toBeCloseTo(30, 0);
  expect(await listUnfinished(outputDir)).toEqual([]);
});
