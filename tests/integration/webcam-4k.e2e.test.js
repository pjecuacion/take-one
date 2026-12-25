/*
 * Purpose: the 4K switch gives Take One the camera's full picture, and takes stay smooth (R132-R134).
 * Expected: off, thin lines in the camera picture are lost; on, they show when you're zoomed in, the line under
 *   the switch names the size, the MP4 is still 1080p with its 30 frames a second, and it's remembered.
 * Related bug/lesson: BUG-035 (gaps are checked after the first half second).
 * Preconditions: fake media: a camera that only sends 4K (like YoloCam), made with ffmpeg in a temp folder.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import ffmpeg from 'ffmpeg-static';
import { closeApp, launchApp, makeTempDir } from './helpers/launch.js';
import { frameTimes, probeVideo } from './helpers/probe.js';
import { startTake, waitForSaved } from './helpers/ui.js';

const seedSettings = {
  countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' },
  layout: { mode: 'side' }, framing: { zoom: 3, panX: 0, panY: 0 }, cameraLook: { filter: 'teal-orange', filterStrength: 1 },
};
let clip;

test.beforeAll(async () => {
  clip = path.join(await makeTempDir('takeone-4k-'), 'lines.mjpeg');
  const lines = "nullsrc=s=3840x2160:r=30,format=yuvj420p,geq=lum='255*mod(X,2)':cb=128:cr=128";
  execFileSync(ffmpeg, ['-v', 'error', '-f', 'lavfi', '-i', lines, '-frames:v', '4', '-q:v', '2', clip]);
  process.env.TAKEONE_FAKE_VIDEO = clip;
});
test.afterAll(() => { delete process.env.TAKEONE_FAKE_VIDEO; });

/** How much the brightness varies along a line through your picture: about 0 when thin lines are lost. */
const detail = (page) => page.evaluate(() => {
  const { data } = document.querySelector('#output').getContext('2d').getImageData(1500, 540, 200, 1);
  const light = Array.from({ length: 200 }, (_, i) => data[i * 4 + 1]);
  const mean = light.reduce((a, b) => a + b) / 200;
  return Math.sqrt(light.reduce((a, b) => a + (b - mean) ** 2, 0) / 200);
});

test('4K shows more detail, stays smooth and is remembered', async () => {
  const { app, page, dataDir, outputDir } = await launchApp({ seedSettings });
  const note = page.locator('#camera-size-note');
  await expect(note).toBeHidden();
  await page.waitForTimeout(1000);
  const before = await detail(page);
  await page.check('#camera-4k-toggle');
  await expect(note).toHaveText('Getting 3840 × 2160 from the camera. The video stays 1080p.');
  await expect.poll(() => detail(page)).toBeGreaterThan(before + 20);

  await startTake(page);
  await expect(page.locator('#camera-4k-toggle')).toBeDisabled();
  await page.waitForTimeout(6000);
  await page.keyboard.press('F9');
  const { file } = await waitForSaved(page);
  expect((await probeVideo(file)).video).toMatchObject({ width: 1920, height: 1080 });
  const times = (await frameTimes(file)).filter((t) => t > 0.5);
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  expect(times.length / (times.at(-1) - times[0])).toBeGreaterThan(28);
  expect(Math.max(...gaps)).toBeLessThan(0.1);
  await closeApp(app);

  const again = await launchApp({ dataDir, outputDir });
  await expect(again.page.locator('#camera-4k-toggle')).toBeChecked();
  await expect(again.page.locator('#camera-size-note')).toContainText('3840 × 2160');
  await again.page.uncheck('#camera-4k-toggle');
  await expect(again.page.locator('#camera-size-note')).toBeHidden();
  await closeApp(again.app);
});
