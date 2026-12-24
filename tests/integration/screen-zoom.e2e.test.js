/*
 * Purpose: zoom to the mouse in the real app (0.15.0, R94-R97).
 * Expected: the button and Ctrl+Alt+Z zoom the recorded screen in and out, also during a take, and
 *   the video shows the part around the mouse with no freeze; only the screen's box zooms; the amount
 *   is remembered but being zoomed in isn't; Just you, a window or no screen can't be zoomed; when
 *   Windows refuses the capture, Take One says so and offers Try again.
 * Related bug/lesson: BUG-035 (gaps are checked after the first half second), BUG-036.
 * Preconditions: fake media, temp folders. The mouse is a stand-in, except in the last test.
 */
import { test, expect } from '@playwright/test';
import { CORNERS, useColourScreen } from './helpers/colour-screen.js';
import { near, readPixel } from './helpers/frames.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { frameTimes, probeVideo } from './helpers/probe.js';
import { isHeld, TEST_KEYS } from './helpers/test-keys.js';
import { startTake, waitForSaved } from './helpers/ui.js';

const seed = (more = {}) => ({
  countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' }, ...more,
});
const pressKey = (app) => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.send('keys:press', 'zoom'));
const keyHeld = (app) => isHeld(app, TEST_KEYS.zoom);
const zoom = (page) => page.evaluate(() => window.__takeOneTest.zoom()?.zoom ?? 1);
const mouseAt = (page, x, y) => page.evaluate((at) => window.__takeOneTest.forceMouse(at), { x, y });

async function open(more) {
  const opened = await launchApp({ seedSettings: seed(more) });
  await useColourScreen(opened.page);
  await expect(opened.page.locator('#screen-zoom')).toBeEnabled();
  return opened;
}

/** A take: whole screen, zoomed at the bottom right, over to the top left, then out. Answers when. */
async function zoomTake(app, page) {
  await mouseAt(page, 0.9, 0.9);
  await startTake(page);
  const start = Date.now();
  const at = {};
  const mark = async (name) => {
    await page.waitForTimeout(900);
    at[name] = (Date.now() - start) / 1000 - 0.25;
  };
  await mark('whole');
  await pressKey(app);
  await mark('bottomRight');
  await mouseAt(page, 0.05, 0.05);
  await page.waitForTimeout(900);
  await mark('topLeft');
  await pressKey(app);
  await mark('wholeAgain');
  await page.keyboard.press('F9');
  const { file } = await waitForSaved(page);
  return { file, at };
}

// Where to look in the video: near the corners of the screen's box, clear of the camera.
const SPOTS = {
  bubble: { layout: { mode: 'bubble' }, topLeft: [200, 200], bottomRight: [1100, 1000] },
  side: { layout: { mode: 'side' }, topLeft: [120, 240], bottomRight: [1300, 840] },
  screen: { source: 'screen', topLeft: [200, 200], bottomRight: [1800, 1000] },
  tall: { source: 'screen', format: 'portrait', topLeft: [100, 400], bottomRight: [980, 880] },
};
for (const [name, { topLeft, bottomRight, ...settings }] of Object.entries(SPOTS)) {
  test(`${name}: a take zooms to the mouse, follows it and zooms out, without a freeze`, async () => {
    const { app, page } = await open({ ...settings, screen: { ...seed().screen, zoom: 2 } });
    const { file, at } = await zoomTake(app, page);
    const looks = async (when, spot, corner) => {
      const seen = await readPixel(file, at[when], ...spot);
      expect(near(seen, CORNERS[corner]), `${when} at ${spot}: ${seen}`).toBe(true);
    };
    for (const when of ['whole', 'wholeAgain']) {
      await looks(when, topLeft, 'topLeft');
      await looks(when, bottomRight, 'bottomRight');
    }
    for (const corner of ['bottomRight', 'topLeft']) {
      await looks(corner, topLeft, corner);
      await looks(corner, bottomRight, corner);
    }
    const info = await probeVideo(file, { countFrames: true });
    expect(info.video.frames).toBeGreaterThan(0.85 * 30 * info.durationSec);
    const times = (await frameTimes(file)).sort((a, b) => a - b).filter((t) => t > 0.5);
    expect(Math.max(...times.slice(1).map((t, i) => t - times[i]))).toBeLessThan(0.1);
    await closeApp(app);
  });
}

test('the button and amounts work, and only the amount is remembered', async () => {
  const { app, page, dataDir, outputDir } = await open();
  await expect(page.locator('[data-zoom="1.5"]')).toHaveClass(/active/);
  await page.click('#screen-zoom');
  await expect.poll(() => zoom(page)).toBe(1.5);
  await expect(page.locator('#screen-zoom')).toHaveText('Zoom out');
  await page.click('[data-zoom="2.5"]');
  await expect.poll(() => zoom(page)).toBe(2.5);
  await closeApp(app);
  const again = await launchApp({ dataDir, outputDir });
  await expect(again.page.locator('[data-zoom="2.5"]')).toHaveClass(/active/);
  expect(await zoom(again.page)).toBe(1);
  await closeApp(again.app);
});

test('Just you and Camera zoom out, and the key is held only with a whole screen', async () => {
  const { app, page } = await open();
  await expect.poll(() => keyHeld(app)).toBe(true);
  await pressKey(app);
  await expect.poll(() => zoom(page)).toBe(1.5);
  await page.click('#layout-camera');
  await expect.poll(() => zoom(page)).toBe(1);
  await expect(page.locator('#screen-zoom')).toBeDisabled();
  await expect(page.locator('#screen-zoom-hint')).toContainText('Just you');
  await pressKey(app); // does nothing here
  await page.click('#layout-side');
  await page.waitForTimeout(500);
  expect(await zoom(page)).toBe(1);
  await pressKey(app);
  await expect.poll(() => zoom(page)).toBe(1.5);
  await page.click('#layout-bubble'); // still shows the screen, so it stays zoomed
  await page.waitForTimeout(500);
  expect(await zoom(page)).toBe(1.5);
  await page.click('#source-camera');
  await expect.poll(() => keyHeld(app)).toBe(false);
  await closeApp(app);
});

test('says so when Windows refuses to capture the screen, and Try again works', async () => {
  const { app, page } = await launchApp({ seedSettings: seed() });
  await useColourScreen(page, { ended: true });
  const message = page.locator('.message', { hasText: "Windows couldn't capture the screen" });
  await expect(message).toBeVisible();
  await expect(page.locator('#screen-zoom')).toBeDisabled();
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => document.createElement('canvas').captureStream(30);
  });
  await message.getByRole('button', { name: 'Try again' }).click();
  await expect(message).toBeHidden();
  await expect(page.locator('#screen-zoom')).toBeEnabled();
  await closeApp(app);
});

test('reads the real mouse on the real main monitor', async () => {
  const { app, page } = await launchApp({ seedSettings: seed() });
  const { id, bounds } = await app.evaluate(({ screen }) => {
    const d = screen.getPrimaryDisplay();
    return { id: String(d.id), bounds: d.bounds };
  });
  const at = await page.evaluate((display) => window.takeOne.zoom.watch(display), id);
  const mouse = await app.evaluate(({ screen }) => screen.getCursorScreenPoint());
  const inside = mouse.x >= bounds.x && mouse.x < bounds.x + bounds.width && mouse.y >= bounds.y && mouse.y < bounds.y + bounds.height;
  if (inside && at) {
    expect(Math.abs(at.x * bounds.width + bounds.x - mouse.x)).toBeLessThan(200); // someone may be moving it
    expect(Math.abs(at.y * bounds.height + bounds.y - mouse.y)).toBeLessThan(200);
  }
  await page.evaluate(() => window.takeOne.zoom.watch(null));
  await closeApp(app);
});
