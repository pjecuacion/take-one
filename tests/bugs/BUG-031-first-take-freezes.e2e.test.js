/*
 * Purpose: BUG-031. The first take after opening Take One has no freeze near the start.
 * Expected: once the app has started (and warmed up its video encoder), a first 2.5 s take has no
 *   gap between frames longer than 0.3 s.
 * Related bug/lesson: BUG-031 (the encoder's slow first start dropped about 0.7 s of frames).
 * Preconditions: fake media, temp folders, bundled ffprobe.
 */
import { test, expect } from '@playwright/test';
import { closeApp, launchApp } from '../integration/helpers/launch.js';
import { largestFrameGap } from '../integration/helpers/probe.js';
import { recordFor } from '../integration/helpers/ui.js';

test('the first take after start has no freeze', async () => {
  const { app, page } = await launchApp({ seedSettings: { countdown: false } });
  await page.waitForFunction(() => window.__takeOneTest.encoderWarm?.() ?? true, null, { timeout: 15_000 });
  const result = await recordFor(page, 2500);
  expect(await largestFrameGap(result.file)).toBeLessThan(0.3);
  await closeApp(app);
});
