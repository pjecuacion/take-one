/*
 * Purpose: the scrolling ticker in the real app and in the saved video (R125-R130).
 * Expected: you switch it on, type and style it in the panel, and it's all there after a restart; its key is
 *   held only while there is a message, and shows or hides the bar during a take; in the MP4 the bar is where
 *   and how it was set, the text moves, and a change of layout never moves the bar.
 * Related bug/lesson: BUG-035 (gaps are checked after the first half second).
 * Preconditions: fake media, a stand-in screen, temp folders.
 */
import { test, expect } from '@playwright/test';
import { useColourScreen } from './helpers/colour-screen.js';
import { near, readPixelTrack } from './helpers/frames.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { frameTimes } from './helpers/probe.js';
import { isHeld, TEST_KEYS } from './helpers/test-keys.js';
import { startTake, waitForSaved } from './helpers/ui.js';

const RED = [255, 0, 0];
const ticker = (page) => page.evaluate(() => window.__takeOneTest.getState().ticker);
const pressKey = (app, action) => app.evaluate(({ BrowserWindow }, a) => BrowserWindow.getAllWindows()[0].webContents.send('keys:press', a), action);
const BAR = { on: true, text: 'Subscribe for part 2\nLinks below', colour: '#ff0000', strength: 1, size: 60, speed: 1 };

async function stop(page) {
  await page.keyboard.press('F9');
  return (await waitForSaved(page)).file;
}

test('the panel sets it up, and it is all still there after a restart', async () => {
  const { app, page, dataDir, outputDir } = await launchApp();
  await expect(page.locator('#ticker-options')).toBeHidden();
  expect(await isHeld(app, TEST_KEYS.ticker)).toBe(false);
  await page.check('#ticker-toggle');
  await expect(page.locator('#ticker-empty')).toBeVisible();
  await page.fill('#ticker-text', 'Hello\nWorld');
  await expect(page.locator('#ticker-empty')).toBeHidden();
  await page.fill('#ticker-label', 'New');
  await page.click('#ticker-bottom');
  await page.fill('#ticker-colour', '#00aa00');
  await page.fill('#ticker-textColour', '#ffff00');
  await page.fill('#ticker-size', '60');
  await page.fill('#ticker-speed', '0.5');
  await page.fill('#ticker-strength', '0.4');
  await expect.poll(() => isHeld(app, TEST_KEYS.ticker)).toBe(true);
  const chosen = {
    on: true, text: 'Hello\nWorld', label: 'New', place: 'bottom', colour: '#00aa00', textColour: '#ffff00', size: 60, speed: 0.5, strength: 0.4,
  };
  expect(await ticker(page)).toEqual(chosen);
  await closeApp(app);

  const again = await launchApp({ dataDir, outputDir });
  expect(await ticker(again.page)).toEqual(chosen);
  await expect(again.page.locator('#ticker-text')).toHaveValue('Hello\nWorld');
  await expect(again.page.locator('#ticker-bottom')).toHaveClass(/active/);
  await pressKey(again.app, 'ticker');
  await expect(again.page.locator('#ticker-toggle')).not.toBeChecked();
  await closeApp(again.app);
});

test('in a take: the key hides and shows the bar, and the text moves', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false, ticker: { ...BAR, place: 'bottom' } } });
  await startTake(page);
  for (let i = 0; i < 2; i += 1) {
    await page.waitForTimeout(1500);
    await pressKey(app, 'ticker');
  }
  await page.waitForTimeout(1500);
  const file = await stop(page);
  const edge = (await readPixelTrack(file, 960, 1074)).map((rgb) => near(rgb, RED, 60)); // under the letters
  const changes = edge.filter((v, i) => i && v !== edge[i - 1]).length;
  expect([edge[0], changes, edge.at(-1)]).toEqual([true, 2, true]);
  const middle = (await readPixelTrack(file, 960, 1023)).slice(0, 40);
  expect(middle.some((rgb) => near(rgb, RED, 60))).toBe(true);
  expect(middle.some((rgb) => rgb[1] > 150)).toBe(true); // a white letter went by
  await closeApp(app);
});

for (const transition of ['pop', 'push', 'fade']) {
  test(`${transition}: a change of layout never moves the bar, and the video stays smooth`, async () => {
    const { app, page } = await launchApp({ seedSettings: {
      countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen', sound: false },
      layout: { mode: 'camera', transition }, ticker: BAR,
    } });
    await useColourScreen(page);
    await startTake(page);
    for (const layout of ['side', 'bubble', 'camera']) {
      await page.waitForTimeout(900);
      await page.click(`#layout-${layout}`);
    }
    await page.waitForTimeout(900);
    const file = await stop(page);
    const edge = await readPixelTrack(file, 700, 4); // above the letters
    expect(edge.length).toBeGreaterThan(80);
    expect(edge.filter((rgb) => !near(rgb, RED, 60))).toEqual([]);
    const times = (await frameTimes(file)).filter((t) => t > 0.5);
    expect(Math.max(...times.slice(1).map((t, i) => t - times[i]))).toBeLessThan(0.1);
    await closeApp(app);
  });
}
