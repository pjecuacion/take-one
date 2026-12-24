/*
 * Purpose: drag your own picture in Side by side (0.17.0, R106-R108).
 * Expected: dragging shows another part of the camera, also in a take, and stops at its edge; Just you
 *   doesn't move; the Picture sliders move the same spot; it's still there after a restart; Auto-frame
 *   refuses with a reason; a text on top of the box is dragged instead.
 * Related bug/lesson: none.
 * Preconditions: fake media; the camera is swapped for one with a red, a green and a blue third.
 */
import { test, expect } from '@playwright/test';
import { near, readPixel } from './helpers/frames.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { probeVideo } from './helpers/probe.js';
import { startTake, waitForSaved } from './helpers/ui.js';

const [RED, GREEN, BLUE] = [[200, 40, 40], [40, 160, 60], [40, 70, 200]];
const YOU = { x: 1664, y: 540 }; // the middle of your box when it's on the right
const seed = (more = {}) => ({
  countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' }, layout: { mode: 'side' }, ...more,
});
const get = (page) => page.evaluate(() => window.__takeOneTest.getState());

/** Opens the camera again as a picture in three colours. */
async function useColourCamera(page) {
  await page.evaluate((colours) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
    const ctx = canvas.getContext('2d');
    const draw = () => colours.forEach((c, i) => {
      ctx.fillStyle = `rgb(${c.join()})`;
      ctx.fillRect(i * 640, 0, 640, 1080);
    });
    draw();
    setInterval(draw, 33);
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => (c.video ? canvas.captureStream(30) : real(c));
  }, [RED, GREEN, BLUE]);
  const other = await page.locator('#camera-select option').evaluateAll((all) => all.find((o) => !o.selected && o.value)?.value);
  await page.selectOption('#camera-select', other);
  await expect.poll(() => shown(page)).toEqual('green');
}

/** The colour in the middle of your box in the preview. */
async function shown(page, at = YOU) {
  const rgb = await page.evaluate(({ x, y }) => [...document.querySelector('#output').getContext('2d').getImageData(x, y, 1, 1).data].slice(0, 3), at);
  return Object.entries({ red: RED, green: GREEN, blue: BLUE }).find(([, c]) => near(rgb, c))?.[0] ?? `other ${rgb}`;
}

async function drag(page, dx, from = YOU) {
  const box = await page.locator('#edit-layer').boundingBox();
  const k = box.width / 1920;
  await page.mouse.move(box.x + from.x * k, box.y + from.y * k);
  await page.mouse.down();
  await page.mouse.move(box.x + (from.x + dx) * k, box.y + from.y * k, { steps: 8 });
  await page.mouse.up();
}

test('dragging during a take shows another part of you, and only in Side by side', async () => {
  const { app, page, dataDir, outputDir } = await launchApp({ seedSettings: seed() });
  await useColourCamera(page);
  await startTake(page);
  await page.waitForTimeout(1500);
  await drag(page, -430); // to the left: shows more of the right, up to the edge
  await expect.poll(() => shown(page)).toBe('blue');
  await page.waitForTimeout(1500);
  await page.keyboard.press('F9');
  const { file } = await waitForSaved(page);
  expect(near(await readPixel(file, 1, YOU.x, YOU.y), GREEN)).toBe(true);
  const { durationSec } = await probeVideo(file);
  expect(near(await readPixel(file, durationSec - 0.6, YOU.x, YOU.y), BLUE)).toBe(true);

  const { layout, framing } = await get(page);
  expect(layout.spot.x).toBeGreaterThan(0.8);
  expect(framing.panX).toBe(0);
  await expect(page.locator('#pan-x')).toHaveValue(String(Math.round(layout.spot.x * 100) / 100));
  await page.click('#layout-camera');
  await expect.poll(() => shown(page, { x: 960, y: 540 })).toBe('green');
  await closeApp(app);

  const again = await launchApp({ dataDir, outputDir });
  expect((await get(again.page)).layout.spot).toEqual(layout.spot);
  await closeApp(again.app);
});

test('it stops at the edge, the sliders move the same spot, and Reset centres it', async () => {
  const { app, page } = await launchApp({ seedSettings: seed() });
  await useColourCamera(page);
  await drag(page, 1200, { x: YOU.x, y: 700 });
  expect((await get(page)).layout.spot).toEqual({ x: -1, y: 0 });
  await expect.poll(() => shown(page)).toBe('red');
  await page.locator('#pan-x').fill('1');
  await expect.poll(() => shown(page)).toBe('blue');
  expect((await get(page)).framing.panX).toBe(0);
  await page.click('#framing-reset');
  await expect.poll(() => shown(page)).toBe('green');
  await closeApp(app);
});

test('Auto-frame refuses with a reason; a text on top is dragged instead', async () => {
  const { app, page } = await launchApp({ seedSettings: seed() });
  await useColourCamera(page);
  await page.locator('#autoframe-toggle').check();
  await drag(page, -200);
  await expect(page.locator('.message', { hasText: 'Auto-frame is placing your picture' })).toBeVisible();
  expect((await get(page)).layout.spot).toBeNull();
  await page.locator('#autoframe-toggle').uncheck();

  await page.click('#add-text');
  const id = (await get(page)).overlays.landscape.at(-1).id;
  const text = async () => (await get(page)).overlays.landscape.find((o) => o.id === id);
  const { x, y, w, h } = await text();
  await drag(page, YOU.x - (x + w / 2), { x: x + w / 2, y: y + h / 2 }); // onto your box
  const before = await text();
  await drag(page, 60, { x: before.x + before.w / 2, y: before.y + before.h / 2 });
  expect((await text()).x).toBeGreaterThan(before.x + 30);
  expect((await get(page)).layout.spot).toBeNull();
  await closeApp(app);
});
