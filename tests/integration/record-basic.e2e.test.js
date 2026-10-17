/*
 * Purpose: recording from the UI produces good MP4s, and the record flow behaves (R16–R21).
 * Expected: a 3 s take is an H.264 + AAC 1920×1080 MP4 of about 3 s with a timestamp name;
 *   portrait takes are 1080×1920; a half-second take with F9 pressed many times gives exactly
 *   one file; devices and format lock during a take; an unusable folder stops the take from
 *   starting; the countdown shows 3, 2, 1 (Review Focus 2 and 4).
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders, bundled ffprobe.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, makeTempDir } from './helpers/launch.js';
import { probeVideo } from './helpers/probe.js';
import { listFiles, listUnfinished, phase, recordFor, startTake, waitForSaved } from './helpers/ui.js';

const NO_COUNTDOWN = { countdown: false };

test('a 3-second take becomes a good MP4', async () => {
  const { app, page, outputDir } = await launchApp({ seedSettings: NO_COUNTDOWN });
  const result = await recordFor(page, 3000);
  expect(result.ok).toBe(true);
  expect(path.basename(result.file)).toMatch(/^\d{4}-\d\d-\d\d \d\d-\d\d-\d\d\.mp4$/);
  const info = await probeVideo(result.file);
  expect(info.video).toMatchObject({ codec: 'h264', width: 1920, height: 1080 });
  expect(info.audio).toMatchObject({ codec: 'aac' });
  expect(Math.abs(info.durationSec - 3)).toBeLessThanOrEqual(0.7);
  expect(await listUnfinished(outputDir)).toEqual([]);
  await closeApp(app);
});

test('a portrait take is 1080×1920', async () => {
  const { app, page } = await launchApp({ seedSettings: { ...NO_COUNTDOWN, format: 'portrait' } });
  const result = await recordFor(page, 2000);
  expect((await probeVideo(result.file)).video).toMatchObject({ width: 1080, height: 1920 });
  await closeApp(app);
});

test('half-second take with F9 pressed many times gives one file', async () => {
  const { app, page, outputDir } = await launchApp({ seedSettings: NO_COUNTDOWN });
  await startTake(page);
  await page.waitForTimeout(500);
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('F9');
  const result = await waitForSaved(page);
  expect(result.ok).toBe(true);
  await page.waitForTimeout(1500); // give any wrongly started take time to show up
  expect(await phase(page)).toBe('idle');
  expect(await listFiles(outputDir)).toHaveLength(1);
  expect((await probeVideo(result.file)).durationSec).toBeGreaterThan(0);
  expect(await listUnfinished(outputDir)).toEqual([]);
  await closeApp(app);
});

test('camera, mic and format are locked while recording', async () => {
  const { app, page } = await launchApp({ seedSettings: NO_COUNTDOWN });
  await startTake(page);
  for (const id of ['#camera-select', '#mic-select', '#format-portrait']) await expect(page.locator(id)).toBeDisabled();
  await page.keyboard.press('F9');
  await waitForSaved(page);
  for (const id of ['#camera-select', '#mic-select', '#format-portrait']) await expect(page.locator(id)).toBeEnabled();
  await closeApp(app);
});

test('an unusable folder stops the take from starting', async () => {
  const dataDir = await makeTempDir('takeone-data-');
  await fs.writeFile(path.join(dataDir, 'blocker.txt'), 'x');
  const outputFolder = path.join(dataDir, 'blocker.txt', 'takes');
  const { app, page } = await launchApp({ dataDir, seedSettings: { ...NO_COUNTDOWN, outputFolder } });
  await page.keyboard.press('F9');
  await expect(page.locator('.message', { hasText: "Can't save to this folder" })).toBeVisible();
  expect(await phase(page)).toBe('idle');
  await expect(page.locator('#timer')).toHaveText('00:00');
  await closeApp(app);
});

test('the countdown shows 3, 2, 1, then records', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: true } });
  await page.keyboard.press('F9');
  await expect(page.locator('#countdown')).toHaveText('3');
  await expect(page.locator('#countdown')).toHaveText('2');
  await expect(page.locator('#countdown')).toHaveText('1');
  await page.waitForFunction(() => window.__takeOneTest.phase() === 'recording');
  await expect(page.locator('#countdown')).toBeHidden();
  await page.keyboard.press('F9');
  expect((await waitForSaved(page)).ok).toBe(true);
  await closeApp(app);
});
