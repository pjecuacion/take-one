/*
 * Purpose: the "Clean up my voice" switch and what it does to a recorded take (R54, R55).
 * Expected: the switch is on by default; a take recorded with it on is cleaned up, its true peak
 *   stays at or under −1 dBFS and it is never louder than −14 LUFS; with it off the take is saved
 *   as before (no clean-up note, a different level); the choice is remembered after a restart.
 *   (Chromium's fake mic only beeps, and a beep is too spiky to reach −14 safely: LESSON-008. The
 *   −14 itself is checked in voice-cleanup.node.test.js with a steady sound.)
 * Related bug/lesson: LESSON-007 (timing, in tests/regression), LESSON-008.
 * Preconditions: fake media, temp folders.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from './helpers/launch.js';
import { loudness } from './helpers/audio.js';
import { recordFor } from './helpers/ui.js';

test('voice clean-up is on by default, runs after Stop, keeps peaks safe, and is remembered', async () => {
  let { app, page, dataDir, outputDir } = await launchApp({ seedSettings: { countdown: false } });
  await expect(page.locator('#voice-toggle')).toBeChecked();

  const cleaned = await recordFor(page, 4000);
  expect(cleaned).toMatchObject({ ok: true, voiceCleanUp: 'done' });
  const on = await loudness(cleaned.file);
  expect(on.truePeak).toBeLessThanOrEqual(-1);
  expect(on.lufs).toBeLessThanOrEqual(-13);

  await page.click('#voice-toggle');
  const plain = await recordFor(page, 4000);
  expect(plain.ok).toBe(true);
  expect(plain.voiceCleanUp).toBeUndefined();
  expect(Math.abs((await loudness(plain.file)).lufs - on.lufs)).toBeGreaterThan(1.5);
  await closeApp(app);

  ({ app, page } = await launchApp({ dataDir, outputDir }));
  await expect(page.locator('#voice-toggle')).not.toBeChecked();
  await closeApp(app);
});
