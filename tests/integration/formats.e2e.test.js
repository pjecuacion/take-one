/*
 * Purpose: the 1:1 and 4:5 picture shapes (R34).
 * Expected: choosing 1:1 makes the canvas 1080×1080 and a take records at 1080×1080; 4:5 makes
 *   it 1080×1350 and records at 1080×1350.
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders, bundled ffprobe.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';
import { probeVideo } from './helpers/probe.js';
import { recordFor } from './helpers/ui.js';

const canvasSize = (page) => page.locator('#output').evaluate((c) => [c.width, c.height]);

for (const [id, w, h] of [['square', 1080, 1080], ['feed', 1080, 1350]]) {
  test(`${id} shape records at ${w}×${h}`, async () => {
    const { app, page } = await launchApp({ seedSettings: { countdown: false } });
    await page.click(`#format-${id}`);
    await expect.poll(() => canvasSize(page)).toEqual([w, h]);
    const result = await recordFor(page, 2000);
    expect((await probeVideo(result.file)).video).toMatchObject({ width: w, height: h });
    await closeApp(app);
  });
}
