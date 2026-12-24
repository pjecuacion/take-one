// Small helpers for driving the record flow in end-to-end tests.
import fs from 'node:fs/promises';
import path from 'node:path';

export const phase = (page) => page.evaluate(() => window.__takeOneTest.phase());

export async function startTake(page) {
  // Like a person would: not in the first second, while the video encoder warms up (BUG-031).
  await page.waitForFunction(() => window.__takeOneTest.encoderWarm?.() ?? true, null, { timeout: 15_000 });
  await page.keyboard.press('F9');
  await page.waitForFunction(() => window.__takeOneTest.phase() === 'recording', null, { timeout: 15_000 });
  // wait until the recorder has really started (the timer runs once it has)
  await page.waitForFunction(() => document.querySelector('#timer').classList.contains('live'));
}

export async function waitForSaved(page, timeout = 60_000) {
  await page.waitForFunction(
    () => window.__takeOneTest.phase() === 'idle' && window.__takeOneTest.lastResult(),
    null,
    { timeout },
  );
  return page.evaluate(() => window.__takeOneTest.lastResult());
}

/** Record for about `ms` milliseconds and return the finalize result. */
export async function recordFor(page, ms) {
  await startTake(page);
  await page.waitForTimeout(ms);
  await page.keyboard.press('F9');
  return waitForSaved(page);
}

export async function listFiles(folder) {
  const names = await fs.readdir(folder).catch(() => []);
  return names.filter((n) => !n.startsWith('.'));
}

export async function listUnfinished(folder) {
  return fs.readdir(path.join(folder, '.unfinished')).catch(() => []);
}

/** Open the colour filter picker, go to a group and choose a look. */
export async function pickLook(page, group, filter) {
  if (await page.locator('#look-tiles').isHidden()) await page.click('#colour-filter');
  await page.click(`[data-group="${group}"]`);
  await page.click(`[data-filter="${filter}"] .look-pick`);
}
