/*
 * Purpose: takes survive the things that usually lose them (R24, R26–R28).
 * Expected: recording while minimised keeps (nearly) every frame; a crash leaves a raw file that
 *   the next start offers to recover into a good MP4; closing the window mid-take still saves an
 *   MP4; an unplugged camera stops the take, saves it and says so (Review Focus 1).
 * Related bug/lesson: LESSON-001.
 * Preconditions: fake media (30 fps), temp folders, bundled ffprobe.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';
import { largestFrameGap, probeVideo } from './helpers/probe.js';
import { listFiles, listUnfinished, startTake, waitForSaved } from './helpers/ui.js';

const NO_COUNTDOWN = { countdown: false };
const exitOf = (app) => new Promise((resolve) => app.process().once('exit', resolve));

test('recording while minimised keeps the frames', async () => {
  const { app, page } = await launchApp({ seedSettings: NO_COUNTDOWN });
  const fps = await page.evaluate(() => window.__takeOneTest.cameraTrack().getSettings().frameRate);
  await startTake(page);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].minimize());
  await page.waitForTimeout(4000);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].restore());
  await page.keyboard.press('F9');
  const result = await waitForSaved(page);
  const info = await probeVideo(result.file, { countFrames: true });
  expect(info.durationSec).toBeGreaterThan(3.5);
  // Takes used to land at 80–90% here because of the first-take freeze (BUG-031, LESSON-005).
  // 75% leaves room for a slow machine; a frozen picture would be far below it, and a long gap.
  expect(info.video.frames).toBeGreaterThanOrEqual(Math.floor(0.75 * fps * info.durationSec));
  expect(await largestFrameGap(result.file)).toBeLessThan(0.5);
  await closeApp(app);
});

test('a crash mid-take can be recovered on the next start', async () => {
  const first = await launchApp({ seedSettings: NO_COUNTDOWN });
  await startTake(first.page);
  await first.page.waitForTimeout(3000);
  const exited = exitOf(first.app);
  // A crash takes the whole app down: kill the main process and all its children at once.
  execFileSync('taskkill', ['/PID', String(first.app.process().pid), '/T', '/F']);
  await exited;
  await new Promise((r) => setTimeout(r, 1500)); // let Windows release the files and the lock
  expect(await listUnfinished(first.outputDir)).toHaveLength(1);

  const second = await launchApp({ dataDir: first.dataDir, outputDir: first.outputDir });
  const offer = second.page.locator('.message', { hasText: 'unfinished recording' });
  await expect(offer).toBeVisible();
  await offer.getByRole('button', { name: 'Recover' }).click();
  await expect(second.page.locator('.message', { hasText: 'Recovered' })).toBeVisible({ timeout: 30_000 });
  expect(await listFiles(first.outputDir)).toHaveLength(1);
  const [name] = await listFiles(first.outputDir);
  const info = await probeVideo(path.join(first.outputDir, name));
  expect(info.video).not.toBeNull();
  expect(info.durationSec).toBeGreaterThanOrEqual(2);
  expect(await listUnfinished(first.outputDir)).toEqual([]);
  await closeApp(second.app);
});

test('closing the window mid-take still saves the take', async () => {
  const { app, page, outputDir } = await launchApp({ seedSettings: NO_COUNTDOWN });
  await startTake(page);
  await page.waitForTimeout(2000);
  const exited = exitOf(app);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await Promise.race([exited, new Promise((_, reject) => setTimeout(() => reject(new Error('app did not exit')), 15_000))]);
  const files = await listFiles(outputDir);
  expect(files).toHaveLength(1);
  expect((await probeVideo(path.join(outputDir, files[0]))).durationSec).toBeGreaterThanOrEqual(1.5);
});

test('an unplugged camera stops the take and saves it', async () => {
  const { app, page } = await launchApp({ seedSettings: NO_COUNTDOWN });
  await startTake(page);
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.__takeOneTest.cameraTrack().dispatchEvent(new Event('ended')));
  const result = await waitForSaved(page);
  await expect(page.locator('.message', { hasText: 'camera was unplugged' })).toBeVisible();
  expect(result.ok).toBe(true);
  expect((await probeVideo(result.file)).durationSec).toBeGreaterThanOrEqual(1.5);
  await closeApp(app);
});
