/*
 * Purpose: BUG-001. A picture overlay must not break the preview or the recording.
 * Expected: "Image" adds an "Image 1" layer served from the page's own origin; the preview canvas
 *   stays readable (not tainted) and shows the picture; a 2 s take still saves, and the recorded
 *   frame shows the picture's red at its centre.
 * Related bug/lesson: BUG-001 (pictures served from app://images tainted the canvas, so frames
 *   could no longer be turned into video).
 * Preconditions: fake media, temp folders; TAKEONE_TEST_IMAGE points at a generated red PNG so no
 *   file dialog opens; bundled ffmpeg.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { test, expect } from '@playwright/test';
import { closeApp, launchApp, makeTempDir } from '../integration/helpers/launch.js';
import { near, readPixel } from '../integration/helpers/frames.js';
import { recordFor } from '../integration/helpers/ui.js';

const RED = [255, 0, 0];

test('a picture overlay is drawn and recorded', async () => {
  const dir = await makeTempDir('takeone-img-');
  const png = path.join(dir, 'logo.png');
  execFileSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0xff0000:s=400x200', '-frames:v', '1', png]);
  process.env.TAKEONE_TEST_IMAGE = png;
  try {
    const { app, page } = await launchApp({ seedSettings: { countdown: false } });
    await page.click('#add-image');
    await expect(page.locator('.layer-name')).toHaveText('Image 1');
    const overlay = await page.evaluate(() => window.__takeOneTest.getState().overlays.landscape[0]);
    expect(overlay.src).toMatch(/^app:\/\/take-one\/images\/[0-9a-f]{12}\.png$/);
    expect(overlay.w / overlay.h).toBeCloseTo(2);
    await expect.poll(() => page.locator('#output').evaluate((c) => {
      const [r, g, b] = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data;
      return r > 200 && g < 60 && b < 60;
    })).toBe(true);

    const result = await recordFor(page, 2000);
    expect(result.ok).toBe(true);
    expect(near(await readPixel(result.file, 1, 960, 540), RED)).toBe(true);
    await closeApp(app);
  } finally {
    delete process.env.TAKEONE_TEST_IMAGE;
  }
});
