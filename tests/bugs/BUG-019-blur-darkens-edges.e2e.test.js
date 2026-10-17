/*
 * Purpose: BUG-019. A blurred background must not go dark at the top and bottom of the frame.
 * Expected: at full blur, the top row of the picture is about as bright as a row a bit lower down
 *   (at least 92% of it).
 * Related bug/lesson: BUG-019 (the blur faded into a see-through edge).
 * Preconditions: fake media (no person, so the blurred backdrop fills the picture), temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';

const rowBrightness = (page, y) => page.locator('#output').evaluate((c, row) => {
  const ctx = c.getContext('2d');
  let sum = 0;
  for (let i = 1; i <= 9; i += 1) {
    const [r, g, b] = ctx.getImageData((c.width * i) / 10, row, 1, 1).data;
    sum += 0.299 * r + 0.587 * g + 0.114 * b;
  }
  return sum / 9;
}, y);

test('blur keeps the edges as bright as the middle', async () => {
  const { app, page } = await launchApp({ seedSettings: { background: { mode: 'blur', blur: 1 } } });
  await expect.poll(() => page.evaluate(() => window.__takeOneTest.segmenterReady()), { timeout: 20_000 }).toBe(true);
  await page.waitForTimeout(500);
  const top = await rowBrightness(page, 1);
  const lower = await rowBrightness(page, 140);
  expect(top / lower).toBeGreaterThanOrEqual(0.92);
  await closeApp(app);
});
