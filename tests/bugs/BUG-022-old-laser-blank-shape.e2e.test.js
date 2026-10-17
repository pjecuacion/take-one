/*
 * Purpose: BUG-022. A laser frame saved by 0.1.1 (no "shape" setting) must show "Rectangle".
 * Expected: selecting the old laser shows Rectangle in its Shape box, not a blank.
 * Related bug/lesson: BUG-022.
 * Preconditions: fake media, temp folders, settings seeded with a 0.1.1-style laser frame.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';

const OLD_LASER = {
  id: 'ov_1', type: 'laser', name: 'Laser frame 1', visible: true, opacity: 1, x: 24, y: 24, w: 1872, h: 1032,
  style: 'rainbow', color: '#ff2bd6', thickness: 10, glow: 1, speed: 1, radius: 28,
};

test('an old laser frame shows Rectangle', async () => {
  const { app, page } = await launchApp({ seedSettings: { overlays: { landscape: [OLD_LASER] } } });
  await page.click('.layer-row');
  await expect(page.locator('#props select').first()).toHaveValue('rect');
  await closeApp(app);
});
