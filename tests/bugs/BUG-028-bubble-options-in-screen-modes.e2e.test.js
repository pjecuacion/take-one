/*
 * Purpose: BUG-028. The bubble settings shown are the ones that do something (R43).
 * Expected: in Screen + camera with the default shape ("Fill the frame", drawn as a circle there)
 *   the border settings show and "Around it" (no effect over a screen) doesn't; Screen only shows
 *   no bubble settings; Camera mode is as before (only for a bubble shape).
 * Related bug/lesson: BUG-028 (the panel looked at the saved shape, not the one in effect).
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';

const TEST_SCREEN = { id: 'test:screen', name: 'Test screen' };

test('bubble settings follow the shape in effect for the source', async () => {
  const { app, page } = await launchApp({ seedSettings: { source: 'screen+camera', screen: TEST_SCREEN } });
  await expect(page.locator('#bubble-border')).toBeVisible();
  await expect(page.locator('#bubble-around')).toBeHidden();
  await page.click('#source-screen');
  await expect(page.locator('#bubble-options')).toBeHidden();
  await page.click('#source-camera');
  await expect(page.locator('#bubble-options')).toBeHidden(); // Fill the frame: no bubble
  await page.selectOption('#bubble-shape', 'circle');
  await expect(page.locator('#bubble-around')).toBeVisible();
  await expect(page.locator('#bubble-border')).toBeVisible();
  await closeApp(app);
});
