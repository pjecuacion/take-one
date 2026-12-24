/*
 * Purpose: the Layout controls and the Ctrl+Alt+K switch in the real app (R82-R86).
 * Expected: the panel shows only in Screen + camera; each control changes the setting and only
 *   useful rows show; settings survive a restart; the layout can change mid-take without a freeze
 *   and both layouts are in the video; the key is held only in Screen + camera at 16:9.
 * Related bug/lesson: LESSON-005 (largest gap).
 * Preconditions: fake media (a second fake camera plays the "Test screen"), temp folders.
 */
import { test, expect } from '@playwright/test';
import { near, readPixel } from './helpers/frames.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { largestFrameGap } from './helpers/probe.js';
import { startTake, waitForSaved } from './helpers/ui.js';

const seed = (more = {}) => ({
  countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' }, ...more,
});
const layout = (page) => page.evaluate(() => window.__takeOneTest.getState().layout);
const keyHeld = (app) => app.evaluate(({ globalShortcut }) => globalShortcut.isRegistered('Control+Alt+K'));
// What the main process sends when Ctrl+Alt+K is pressed.
const pressKey = (app) => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send('layout:toggle'));

test('the controls change the layout, and it is still there after a restart', async () => {
  const { app, page, dataDir, outputDir } = await launchApp({ seedSettings: seed() });
  await expect(page.locator('#layout-bubble')).toHaveClass(/active/); // updates change nobody's picture
  await expect(page.locator('#layout-options')).toBeHidden();
  await page.click('#layout-side');
  await expect(page.locator('#screen-fill-row')).toBeHidden();
  await expect(page.locator('#bubble-shape-row')).toBeHidden();
  await expect(page.locator('#bubble-border')).toBeVisible();
  await page.click('#layout-swap');
  await page.selectOption('#layout-motion', 'waves');
  await page.click('.swatch[title="Teal"]');
  await page.locator('#layout-speed').fill('0');
  const picked = { mode: 'side', cameraSide: 'left', behind: 'moving', motion: 'waves', colour: '#14b8a6', speed: 0 };
  expect(await layout(page)).toMatchObject(picked);
  await page.selectOption('#layout-behind', 'colour');
  await expect(page.locator('#layout-motion')).toBeHidden();
  await expect(page.locator('#layout-swatches')).toBeVisible();
  await closeApp(app);

  const again = await launchApp({ dataDir, outputDir });
  expect(await layout(again.page)).toMatchObject({ ...picked, behind: 'colour' });
  await expect(again.page.locator('#layout-side')).toHaveClass(/active/);
  await closeApp(again.app);
});

test('only Screen + camera at 16:9 has side by side and holds the key', async () => {
  const { app, page } = await launchApp({ seedSettings: seed({ layout: { mode: 'side' } }) });
  await expect.poll(() => keyHeld(app)).toBe(true);
  await page.click('#format-portrait');
  await expect(page.locator('#layout-side')).toBeDisabled();
  await expect(page.locator('#layout-needs-wide')).toBeVisible();
  await expect.poll(() => keyHeld(app)).toBe(false);
  await pressKey(app); // a late press changes nothing
  expect((await layout(page)).mode).toBe('side');
  await page.click('#format-landscape');
  await expect.poll(() => keyHeld(app)).toBe(true);
  await page.click('#source-camera');
  await expect(page.locator('#layout-panel')).toBeHidden();
  await expect.poll(() => keyHeld(app)).toBe(false);
  await closeApp(app);
});

test('switching during a take: both layouts are in the video, with no freeze', async () => {
  const colour = { mode: 'side', behind: 'colour', colour: '#2040a0' };
  const { app, page } = await launchApp({ seedSettings: seed({ layout: colour }) });
  await page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()), null, { timeout: 15_000 });
  await startTake(page);
  await page.waitForTimeout(2000);
  await pressKey(app);
  await expect.poll(async () => (await layout(page)).mode).toBe('bubble');
  await page.waitForTimeout(2000);
  await page.click('#layout-side');
  await page.waitForTimeout(2000);
  await page.keyboard.press('F9');
  const { file } = await waitForSaved(page);
  const behind = async (at) => near(await readPixel(file, at, 960, 80), [32, 64, 160]);
  expect([await behind(0.8), await behind(3), await behind(5)]).toEqual([true, false, true]);
  expect(await largestFrameGap(file)).toBeLessThan(0.2);
  await closeApp(app);
});

test('a key another app already has: Take One says so, and the buttons still work', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  // Stands in for another app: the key is taken before Take One asks for it.
  await app.evaluate(({ globalShortcut }) => globalShortcut.register('Control+Alt+K', () => {}));
  await page.click('#source-screen-camera');
  await page.locator('.source-card[data-id="test:screen"]').click();
  await expect(page.locator('.message', { hasText: 'Ctrl+Alt+K is used by another app' })).toBeVisible();
  await page.click('#layout-side');
  expect((await layout(page)).mode).toBe('side');
  await closeApp(app);
});
