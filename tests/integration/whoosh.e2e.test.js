/*
 * Purpose: a whoosh in the saved video when the layout changes during a take (0.20.0, R118-R121).
 * Expected: chosen in the Layout panel; it's heard as the picture starts to move, for buttons and keys; none
 *   with Cut or Off; Listen can't be pressed during a take; the choice is there after a restart.
 * Related bug/lesson: LESSON-016 (the file starts before the recorder says so).
 * Preconditions: fake media with the mic and the computer sound silenced; the camera is swapped for one that stands still.
 */
import { test, expect } from '@playwright/test';
import { makeWhoosh } from '../../src/shared/whoosh.js';
import { useColourCamera } from './helpers/colour-camera.js';
import { closeApp, launchApp } from './helpers/launch.js';
import { startTake, waitForSaved } from './helpers/ui.js';
import { peakBetween, pictureChanges, samplesOf, startsAt } from './helpers/whoosh-sound.js';

const LEAD = startsAt(makeWhoosh('quick'));
const seedSettings = {
  countdown: false, voiceCleanUp: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen', sound: false },
  layout: { mode: 'side', behind: 'colour' },
};
const BESIDE_YOU = { x: 1414, y: 300, w: 32, h: 480 }; // the gap your box grows into first
const get = (page) => page.evaluate(() => window.__takeOneTest.getState());

/** A take that goes to Just you after about 2 seconds. */
async function takeWithSwitch(page) {
  await page.evaluate(() => { window.__takeOneTest.micTrack().enabled = false; });
  await startTake(page);
  await expect(page.locator('#whoosh-listen')).toBeDisabled();
  await page.waitForTimeout(2000);
  await page.click('#layout-camera');
  await page.waitForTimeout(1500);
  await page.keyboard.press('F9');
  return waitForSaved(page);
}

test('it is heard just as the picture starts to move', async () => {
  const { app, page, dataDir, outputDir } = await launchApp({ seedSettings });
  await useColourCamera(page, { x: 1664, y: 540 });
  await expect(page.locator('#whoosh-options')).toBeHidden();
  await page.selectOption('#whoosh-sound', 'quick');
  await page.locator('#whoosh-volume').fill('1');
  await page.click('#whoosh-listen');
  const { ok, file, whoosh } = await takeWithSwitch(page);
  expect({ ok, whoosh }).toEqual({ ok: true, whoosh: undefined });
  const moved = (await pictureChanges(file, BESIDE_YOU)).find((t) => t > 1);
  const heard = startsAt(await samplesOf(file), 1) - LEAD;
  console.log(`picture moves at ${moved.toFixed(3)} s, whoosh at ${heard.toFixed(3)} s`);
  expect(Math.abs(heard - moved)).toBeLessThan(0.15);
  await closeApp(app);
  const again = await launchApp({ dataDir, outputDir });
  expect((await get(again.page)).whoosh).toEqual({ sound: 'quick', volume: 1 });
  await closeApp(again.app);
});

for (const [name, whoosh, transition] of [['Off', { sound: 'off' }, 'pop'], ['Cut', { sound: 'quick', volume: 1 }, 'cut']]) {
  test(`${name}: no whoosh`, async () => {
    const { app, page } = await launchApp({ seedSettings: { ...seedSettings, whoosh, layout: { ...seedSettings.layout, transition } } });
    const { file } = await takeWithSwitch(page);
    expect(peakBetween(await samplesOf(file), 0, 5)).toBeLessThan(0.01);
    await closeApp(app);
  });
}
