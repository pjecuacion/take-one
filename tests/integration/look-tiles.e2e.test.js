/*
 * Purpose: the colour filter picker in the real app (R90-R93).
 * Expected: it opens at the group your look is in, with a picture of the camera on every tile; a
 *   look picked from a tile is in the preview; a star keeps it under Favourites after a restart;
 *   opening groups during a take causes no freeze; every built-in look loads.
 * Related bug/lesson: none.
 * Preconditions: fake media (the fake camera has colour), temp folders, bundled ffmpeg.
 */
import { test, expect } from '@playwright/test';
import { LOOK_GROUPS } from '../../src/shared/builtin-looks.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { frameTimes } from './helpers/probe.js';
import { pickLook, startTake, waitForSaved } from './helpers/ui.js';

/** For each tile: how far its colours are from grey, or null while it's still empty. */
const tileColours = (page) => page.locator('.look-tile canvas').evaluateAll((all) => all.map((c) => {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  if (d[3] === 0) return null;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]);
  return sum / (d.length / 4);
}));

test('groups, tiles, picking a look, and a favourite that stays after a restart', async () => {
  const first = await launchApp({ seedSettings: { cameraLook: { filter: 'noir' } } });
  const { page } = first;
  await expect(page.locator('#colour-filter')).toHaveText('Noir');
  await expect(page.locator('#look-tiles')).toBeHidden();
  await page.click('#colour-filter');
  await expect(page.locator('.chip.active')).toHaveText('Black & white');
  await expect(page.locator('.look-tile')).toHaveCount(7); // no filter + 6
  await expect.poll(async () => (await tileColours(page)).includes(null)).toBe(false);
  const [plain, ...greys] = await tileColours(page);
  expect(plain).toBeGreaterThan(20); // the fake camera's own colours
  expect(Math.max(...greys)).toBeLessThan(20);

  await pickLook(page, 'cinema', 'golden-hour');
  await expect(page.locator('#colour-filter')).toHaveText('Golden hour');
  await expect(page.locator('.look-tile.active')).toHaveText(/Golden hour/);
  await page.hover('[data-filter="moonlight"]');
  await page.click('[data-filter="moonlight"] .look-star');
  await expect(page.locator('#colour-filter')).toHaveText('Golden hour'); // a star doesn't pick it
  await expect(page.locator('.chip').first()).toHaveText('★ Favourites');
  await closeApp(first.app);

  const again = await launchApp({ dataDir: first.dataDir });
  await expect(again.page.locator('#colour-filter')).toHaveText('Golden hour');
  await again.page.click('#colour-filter');
  await again.page.click('[data-group="favourites"]');
  await expect(again.page.locator('.look-tile')).toHaveText([/No filter/, /Moonlight/]);
  await again.page.hover('[data-filter="moonlight"]');
  await again.page.click('[data-filter="moonlight"] .look-star');
  await expect(again.page.locator('[data-group="favourites"]')).toHaveCount(0);
  await closeApp(again.app);
});

test('every built-in look loads', async () => {
  const { app, page } = await launchApp();
  for (const { key, looks } of LOOK_GROUPS) {
    for (const { id, name } of looks) {
      await pickLook(page, key, id);
      await expect(page.locator('#colour-filter')).toHaveText(name);
    }
  }
  expect(await page.evaluate(() => window.__takeOneTest.cameraLookProblem())).toBeNull();
  await expect(page.locator('.message.error')).toHaveCount(0);
  await closeApp(app);
});

for (const source of ['camera', 'screen+camera']) {
  test(`opening every group during a take: no freeze (${source})`, async () => {
    const { app, page } = await launchApp({
      seedSettings: { countdown: false, source, screen: { id: 'test:screen', name: 'Test screen' } },
    });
    if (source !== 'camera') await page.waitForFunction(() => Boolean(window.__takeOneTest.screenTrack()));
    await startTake(page);
    await page.waitForTimeout(800); // the start of a take has its own pause on a busy PC (BUG-035)
    await page.click('#colour-filter');
    for (const { key, looks } of LOOK_GROUPS) {
      await pickLook(page, key, looks[1].id);
      await page.waitForTimeout(400);
    }
    await page.keyboard.press('F9');
    const { file } = await waitForSaved(page);
    const times = (await frameTimes(file)).sort((a, b) => a - b).filter((t) => t > 0.5);
    expect(times.length).toBeGreaterThan(90);
    expect(Math.max(...times.slice(1).map((t, i) => t - times[i]))).toBeLessThan(0.1);
    await closeApp(app);
  });
}
