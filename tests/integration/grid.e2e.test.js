/*
 * Purpose: the 3×3 grid lines in the preview (R53).
 * Expected: the grid is on by default and drawn on the see-through layer at the thirds; the
 *   output picture and a recorded take have no grid; switching it off clears the lines; the choice
 *   is remembered after a restart.
 * Related bug/lesson: none.
 * Preconditions: fake media, temp folders, a box overlay over the whole picture so the output has
 *   one known colour.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';
import { near, readPixel } from './helpers/frames.js';
import { recordFor } from './helpers/ui.js';

const RED = [225, 29, 72]; // #e11d48
const FULL_BOX = {
  id: 'ov_1', type: 'box', name: 'Box 1', visible: true, opacity: 1,
  x: 0, y: 0, w: 1920, h: 1080, fill: '#e11d48', stroke: null, strokeWidth: 0, radius: 0,
};

/** Alpha of the see-through layer at a share of its size: on a line (1/3) and between lines (1/6). */
const layerAlpha = (page, fx, fy) => page.locator('#edit-layer').evaluate((c, [x, y]) => {
  const px = c.getContext('2d').getImageData(Math.round(c.width * x), Math.round(c.height * y), 1, 1).data;
  return px[3];
}, [fx, fy]);

const outputPixel = (page, x, y) => page.locator('#output').evaluate(
  (c, [px, py]) => Array.from(c.getContext('2d').getImageData(px, py, 1, 1).data.slice(0, 3)),
  [x, y],
);

test('the grid shows in the preview only, switches off, and is remembered', async () => {
  const seed = { countdown: false, overlays: { landscape: [FULL_BOX] } };
  let { app, page, dataDir, outputDir } = await launchApp({ seedSettings: seed });
  await expect(page.locator('#grid-toggle')).toBeChecked();
  await expect.poll(() => layerAlpha(page, 1 / 3, 1 / 2)).toBeGreaterThan(100); // up-and-down line
  await expect.poll(() => layerAlpha(page, 1 / 2, 2 / 3)).toBeGreaterThan(100); // across line
  expect(await layerAlpha(page, 1 / 6, 1 / 6)).toBe(0);

  // The output (what gets recorded) is just the red box, even on the grid lines.
  expect(near(await outputPixel(page, 640, 540), RED, 2)).toBe(true);
  const result = await recordFor(page, 1500);
  expect(result.ok).toBe(true);
  expect(near(await readPixel(result.file, 0.5, 640, 540), RED)).toBe(true);
  expect(near(await readPixel(result.file, 0.5, 960, 720), RED)).toBe(true);

  await page.click('#grid-toggle');
  await expect.poll(() => layerAlpha(page, 1 / 3, 1 / 2)).toBe(0);
  await closeApp(app);

  ({ app, page } = await launchApp({ dataDir, outputDir }));
  await expect(page.locator('#grid-toggle')).not.toBeChecked();
  expect(await layerAlpha(page, 1 / 3, 1 / 2)).toBe(0);
  await closeApp(app);
});
