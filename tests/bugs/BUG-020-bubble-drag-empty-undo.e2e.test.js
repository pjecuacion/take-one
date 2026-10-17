/*
 * Purpose: BUG-020. Moving the camera bubble must not add an empty undo step.
 * Expected: add a box, move the bubble, press Ctrl+Z: the box (the last overlay change) is undone.
 * Related bug/lesson: BUG-020 (each bubble drag pushed a snapshot, so Ctrl+Z seemed to do nothing).
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';

test('Ctrl+Z after moving the bubble undoes the last overlay change', async () => {
  const { app, page } = await launchApp({ seedSettings: { bubble: { shape: 'circle' } } });
  await page.click('#add-star');
  await expect(page.locator('.layer-row')).toHaveCount(1);
  const box = await page.locator('#edit-layer').boundingBox();
  // grab the bubble beside the star (the star sits in the middle, on top of the bubble)
  const start = { x: box.x + box.width * 0.36, y: box.y + box.height * 0.3 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 60, start.y + 20, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('#props h2')).toHaveText('Camera bubble');
  await page.keyboard.press('Control+z');
  await expect(page.locator('.layer-row')).toHaveCount(0);
  await closeApp(app);
});
