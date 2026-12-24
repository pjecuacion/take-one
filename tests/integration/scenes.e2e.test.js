/*
 * Purpose: scenes with your own keys in the real app (0.16.0, R99-R103).
 * Expected: a scene saves the setup and gives it back, but not the camera, mic, screen or layers; it
 *   changes only with Update; rename, move, delete and undo work and stay after a restart; keys can be
 *   changed, bad ones are refused, and F9 doesn't start a take while choosing; switching scenes during
 *   a take is in the video without a freeze and never shows the real room.
 * Related bug/lesson: BUG-035 (gaps are checked after the first half second).
 * Preconditions: fake media (a second fake camera plays the "Test screen"), temp folders.
 */
import { test, expect } from '@playwright/test';
import { defaultSettings } from '../../src/shared/settings-schema.js';
import { setupOf } from '../../src/shared/settings-scenes.js';
import { near, readPixel } from './helpers/frames.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { frameTimes, probeVideo } from './helpers/probe.js';
import { isHeld, SCENE_KEYS, shown, SPARE_KEY, TEST_KEYS } from './helpers/test-keys.js';
import { startTake, waitForSaved } from './helpers/ui.js';

const base = defaultSettings('x');
const seed = (more = {}) => ({
  countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' }, ...more,
});
const scene = (id, name, n, layout, more = {}) => ({
  id, name, key: SCENE_KEYS[n - 1], setup: setupOf({ ...base, ...more, layout: { ...base.layout, ...layout } }),
});
const get = (page) => page.evaluate(() => window.__takeOneTest.getState());
const row = (page, name) => page.locator('.scene', { hasText: name });
// What the main process sends when a key is pressed.
const press = (app, action) => app.evaluate(({ BrowserWindow }, a) => BrowserWindow.getAllWindows()[0].webContents.send('keys:press', a), action);

test('save, switch, update, rename, move, delete and undo; still there after a restart', async () => {
  const { app, page, dataDir, outputDir } = await launchApp({ seedSettings: seed() });
  await expect(page.locator('#scenes-empty')).toBeVisible();
  await page.click('#layout-side');
  await page.selectOption('#layout-motion', 'waves');
  await page.click('#scene-save');
  await page.locator('.scene-rename').fill('Demo');
  await page.keyboard.press('Enter');
  await expect(row(page, 'Demo').locator('.key-field')).toHaveText('Ctrl+Alt+1');

  await page.click('#layout-camera');
  await expect(row(page, 'Demo')).toHaveClass(/changed/);
  await page.click('#scene-save');
  await page.locator('.scene-rename').fill('Intro');
  await page.keyboard.press('Enter');
  await row(page, 'Demo').locator('.scene-pick').click();
  await expect.poll(async () => (await get(page)).layout).toMatchObject({ mode: 'side', motion: 'waves' });

  await page.selectOption('#layout-motion', 'glow'); // changes the scene only with Update
  await row(page, 'Intro').locator('.scene-pick').click();
  await expect.poll(async () => (await get(page)).layout.mode).toBe('camera');
  await row(page, 'Demo').locator('.scene-pick').click();
  await expect.poll(async () => (await get(page)).layout.motion).toBe('waves');
  await page.selectOption('#layout-motion', 'glow');
  await page.click('.scene-update');
  await expect(row(page, 'Demo')).not.toHaveClass(/changed/);
  await expect(page.locator('.scene-update')).toBeDisabled();

  await page.click('.scene-tools button[title="Move down"]');
  await expect(page.locator('.scene-name')).toHaveText(['Intro', 'Demo']);
  await page.click('.scene-tools button[title="Delete this scene"]');
  await expect(page.locator('.scene-name')).toHaveText(['Intro']);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.scene-name')).toHaveText(['Intro', 'Demo']);
  await closeApp(app);

  const again = await launchApp({ dataDir, outputDir });
  await expect(again.page.locator('.scene-name')).toHaveText(['Intro', 'Demo']);
  await press(again.app, `scene:${(await get(again.page)).scenes[1].id}`);
  await expect.poll(async () => (await get(again.page)).layout.motion).toBe('glow');
  await closeApp(again.app);
});

test('a scene leaves the screen, sound, shape and layers alone, and works in Camera too', async () => {
  const { app, page } = await launchApp({ seedSettings: seed({
    source: 'camera', format: 'portrait', mirror: true, scenes: [scene('a', 'Demo', 1, { mode: 'side' }, { background: { mode: 'colour', colour: '#2040a0' } })],
  }) });
  await expect(page.locator('#scenes-look-only')).toBeVisible();
  const before = await get(page);
  await press(app, 'scene:a');
  await expect.poll(async () => (await get(page)).background.mode).toBe('colour');
  const after = await get(page);
  for (const key of ['source', 'format', 'mirror', 'mic', 'camera', 'overlays']) expect(after[key]).toEqual(before[key]);
  expect(after.screen).toMatchObject({ id: 'test:screen', sound: true });
  await closeApp(app);
});

test('keys can be changed, bad ones are refused, and F9 is safe while choosing', async () => {
  const { app, page } = await launchApp({ seedSettings: seed({ scenes: [scene('a', 'Demo', 1, {}), scene('b', 'Intro', 2, {})] }) });
  const field = row(page, 'Demo').locator('.key-field');
  await expect.poll(() => isHeld(app, SCENE_KEYS[0])).toBe(true);
  await field.click();
  await expect(field).toHaveText('Press a key…');
  await expect.poll(() => isHeld(app, SCENE_KEYS[1])).toBe(false); // let go, or the press would switch scenes
  await page.keyboard.press('Control+Shift+F7');
  await expect(field).toHaveText('Ctrl+Shift+F7');
  await expect.poll(() => isHeld(app, 'Control+Shift+F7')).toBe(true);
  expect(await isHeld(app, SCENE_KEYS[0])).toBe(false);
  expect(await isHeld(app, SCENE_KEYS[1])).toBe(true);

  for (const [key, why] of [['F9', 'Take One uses F8'], ['a', 'Add Ctrl or Alt'], [SCENE_KEYS[1], '"Intro" already uses it'], [TEST_KEYS['layout-camera'], '"Just you" already uses it']]) {
    await field.click();
    await page.keyboard.press(key);
    await expect(page.locator('.message', { hasText: why })).toBeVisible();
    await expect(field).toHaveText('Ctrl+Shift+F7');
  }
  expect(await page.evaluate(() => window.__takeOneTest.phase())).toBe('idle');
  await field.click();
  await page.keyboard.press('Escape');
  await expect(field).toHaveText('Ctrl+Shift+F7');
  await field.click();
  await page.keyboard.press('Backspace');
  await expect(field).toHaveText('No key');

  await page.click('#key-layout-camera');
  await page.keyboard.press(SPARE_KEY);
  await expect(page.locator('#key-layout-camera')).toHaveText(shown(SPARE_KEY));
  await expect.poll(() => isHeld(app, SPARE_KEY)).toBe(true);
  expect(await isHeld(app, TEST_KEYS['layout-camera'])).toBe(false);
  await closeApp(app);
});

test('switching scenes during a take: each is in the video, no freeze, never the real room', async () => {
  const blue = { behind: 'colour', colour: '#2040a0' };
  const { app, page } = await launchApp({ seedSettings: seed({ scenes: [
    scene('intro', 'Intro', 1, { mode: 'camera' }, { background: { mode: 'colour', colour: '#a02020' }, cameraLook: { ...base.cameraLook, filter: 'golden-hour' } }),
    scene('demo', 'Demo', 2, { mode: 'side', ...blue }, { cameraLook: { ...base.cameraLook, filter: 'noir' } }),
    scene('left', 'Left', 3, { mode: 'side', cameraSide: 'left', behind: 'colour', colour: '#208040' }),
  ] }) });
  await page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()));
  await page.evaluate(() => {
    window.__room = 0;
    setInterval(() => {
      const t = window.__takeOneTest;
      if (t.getState().background.mode !== 'none' && !t.segmenterReady()) window.__room += 1;
    }, 4);
  });
  await startTake(page);
  const start = Date.now();
  await page.waitForTimeout(800); // the start of a take has its own pause on a busy PC (BUG-035)
  const at = {};
  for (const id of ['intro', 'demo', 'left']) {
    await press(app, `scene:${id}`);
    await page.waitForTimeout(1000);
    at[id] = (Date.now() - start) / 1000 - 0.3;
  }
  await page.keyboard.press('F9');
  const { file } = await waitForSaved(page);
  expect(await page.evaluate(() => window.__room)).toBe(0);
  const corner = (id) => readPixel(file, at[id], 8, 8);
  expect(near(await corner('intro'), [160, 32, 32]), 'intro').toBe(true);
  expect(near(await corner('demo'), [32, 64, 160]), 'demo').toBe(true);
  expect(near(await corner('left'), [32, 128, 64]), 'left').toBe(true);
  const info = await probeVideo(file, { countFrames: true });
  expect(info.video.frames).toBeGreaterThan(0.85 * 30 * info.durationSec);
  const times = (await frameTimes(file)).sort((a, b) => a - b).filter((t) => t > 0.5);
  expect(Math.max(...times.slice(1).map((t, i) => t - times[i]))).toBeLessThan(0.1);
  await closeApp(app);
});
