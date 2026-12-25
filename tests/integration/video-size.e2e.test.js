/*
 * Purpose: saving videos in 1440p and 4K (R135-R138).
 * Expected: the MP4 has the chosen size in 16:9 and 9:16, 30 frames a second and no gaps, also right after the
 *   size was changed; everything sits in the same place at every size; thin lines on the screen survive in 4K; a
 *   bigger size turns the camera's 4K picture on; the choice is locked in a take and remembered.
 * Related bug/lesson: BUG-031 (the encoder starts over for a new size), BUG-035 (gaps after the first half second).
 * Preconditions: fake media, a stand-in screen, temp folders, bundled ffprobe.
 */
import { test, expect } from '@playwright/test';
import { createOverlay } from '../../src/renderer/overlays/model.js';
import { useColourScreen } from './helpers/colour-screen.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { frameTimes, probeVideo } from './helpers/probe.js';
import { recordFor, startTake, waitForSaved } from './helpers/ui.js';

const OUT = { w: 1920, h: 1080 };
const seed = (more = {}) => ({
  countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' }, ...more,
});
const canvasSize = (page) => page.locator('#output').evaluate((c) => [c.width, c.height]);

async function expectSmooth(file) {
  const times = (await frameTimes(file)).filter((t) => t > 0.5);
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  expect(times.length / (times.at(-1) - times[0])).toBeGreaterThan(28);
  expect(Math.max(...gaps)).toBeLessThan(0.1);
}

for (const [format, size, width, height] of [
  ['landscape', '1440p', 2560, 1440], ['landscape', '4k', 3840, 2160], ['portrait', '4k', 2160, 3840],
]) {
  test(`${format} in ${size} is saved at ${width}×${height} and is smooth, right after choosing it`, async () => {
    const { app, page } = await launchApp({ seedSettings: seed({ format }) });
    await page.waitForFunction(() => window.__takeOneTest.encoderWarm());
    await page.click(`#video-size-${size}`);
    await expect.poll(() => canvasSize(page)).toEqual([width, height]);
    const { file } = await recordFor(page, 4000);
    expect((await probeVideo(file)).video).toMatchObject({ codec: 'h264', width, height });
    await expectSmooth(file);
    await closeApp(app);
  });
}

/** The preview, made small, as a list of numbers: down to the top of the ticker's bar, not its moving text. */
const small = (page) => page.evaluate(() => {
  const c = Object.assign(document.createElement('canvas'), { width: 320, height: 180 });
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(document.querySelector('#output'), 0, 0, 320, 180);
  return [...ctx.getImageData(0, 0, 320, 168).data];
});
const difference = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length;

for (const [name, look] of [
  ['bubble', { bubble: { shape: 'circle', border: 'line', borderWidth: 20 }, layout: { mode: 'bubble' } }],
  ['side by side', { layout: { mode: 'side', motion: 'squares', speed: 0, strength: 1 } }],
]) {
  test(`${name}: everything stays where it is at every size`, async () => {
    const overlays = { landscape: [
      createOverlay('text', OUT, 1, { id: 'ov_1', x: 200, y: 700, text: 'Same place' }),
      createOverlay('box', OUT, 2, { id: 'ov_2', x: 900, y: 300 }),
    ] };
    const ticker = { on: true, text: 'Hello', label: 'New', place: 'bottom', speed: 0 };
    const { app, page } = await launchApp({ seedSettings: seed({ ...look, overlays, ticker }) });
    await useColourScreen(page);
    await page.check('#camera-4k-toggle'); // opens the camera again, now as a still picture too
    await expect(page.locator('#camera-size-note')).toContainText('2560'); // that picture's size
    await page.waitForTimeout(1000);
    const before = await small(page);
    for (const [size, width] of [['1440p', 2560], ['4k', 3840]]) {
      await page.click(`#video-size-${size}`);
      await expect.poll(async () => (await canvasSize(page))[0]).toBe(width);
      await expect.poll(async () => difference(before, await small(page))).toBeLessThan(0.7);
    }
    await closeApp(app);
  });
}

test('thin lines on the screen survive side by side in 4K', async () => {
  const { app, page } = await launchApp({ seedSettings: seed({ layout: { mode: 'side', cameraSide: 'right' } }) });
  await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 2560, height: 1440 });
    const ctx = canvas.getContext('2d');
    setInterval(() => {
      for (let x = 0; x < 2560; x += 1) {
        ctx.fillStyle = x % 2 ? '#fff' : '#000';
        ctx.fillRect(x, 0, 1, 1440);
      }
    }, 100);
    navigator.mediaDevices.getUserMedia = async () => canvas.captureStream(30);
  });
  await page.click('#screen-sound'); // opens the screen again
  const detail = () => page.locator('#output').evaluate((c) => {
    const k = c.width / 1920;
    const { data } = c.getContext('2d').getImageData(500 * k, 540 * k, 300, 1);
    const light = Array.from({ length: 300 }, (_, i) => data[i * 4 + 1]);
    const mean = light.reduce((a, b) => a + b) / 300;
    return Math.sqrt(light.reduce((a, b) => a + (b - mean) ** 2, 0) / 300);
  });
  await page.waitForTimeout(1500);
  const before = await detail();
  await page.click('#video-size-4k');
  await expect.poll(detail).toBeGreaterThan(before * 1.5);
  await closeApp(app);
});

test('it turns on the 4K camera picture, is locked in a take and is remembered', async () => {
  const { app, page, dataDir, outputDir } = await launchApp({ seedSettings: seed() });
  const in4k = page.locator('#camera-4k-toggle');
  const chosen = page.locator('#video-size-4k');
  const note = page.locator('#video-size-note');
  await expect(page.locator('#video-size-1080p')).toHaveClass(/active/); // updates change nobody's videos
  await expect(note).toContainText('90 MB');
  await expect(in4k).not.toBeChecked();
  await chosen.click();
  await expect(chosen).toHaveClass(/active/);
  await expect(note).toContainText('300 MB');
  await expect(in4k).toBeChecked();
  await in4k.uncheck(); // your choice: it stays off
  await startTake(page);
  for (const size of ['1080p', '1440p', '4k']) await expect(page.locator(`#video-size-${size}`)).toBeDisabled();
  await page.waitForTimeout(1000);
  await page.keyboard.press('F9');
  await waitForSaved(page);
  await expect(chosen).toBeEnabled();
  await closeApp(app);

  const again = await launchApp({ dataDir, outputDir });
  await expect(again.page.locator('#video-size-4k')).toHaveClass(/active/);
  await expect(again.page.locator('#camera-4k-toggle')).not.toBeChecked();
  expect(await canvasSize(again.page)).toEqual([3840, 2160]);
  await closeApp(again.app);
});
