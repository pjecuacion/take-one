/*
 * Purpose: a take stays smooth while other programs use the whole processor (BUG-037, R131).
 * Expected: during a take every Take One process goes before ordinary programs, and with the processor
 *   full the video keeps its 30 frames a second; after the take they're all as they were.
 * Related bug/lesson: BUG-037; BUG-035 (gaps are checked after the first half second).
 * Preconditions: fake media, temp folders. Fills the processor for about 10 s.
 */
import { spawn } from 'node:child_process';
import os from 'node:os';
import { test, expect } from '@playwright/test';
import { useColourScreen } from '../integration/helpers/colour-screen.js';
import { closeApp, launchApp } from '../integration/helpers/launch.js';
import { frameTimes } from '../integration/helpers/probe.js';
import { startTake, waitForSaved } from '../integration/helpers/ui.js';

const NORMAL = os.constants.priority.PRIORITY_NORMAL;
const SPIN = 'const end = Date.now() + 15000; while (Date.now() < end);';

/** Twice as many busy programs as the processor has cores. Returns stop(). */
function fillProcessor() {
  const busy = Array.from({ length: os.cpus().length * 2 }, () => spawn(process.execPath, ['-e', SPIN]));
  return () => busy.forEach((p) => p.kill());
}
const priorities = async (app) => {
  const pids = await app.evaluate(({ app: a }) => a.getAppMetrics().map((p) => p.pid));
  return pids.map((pid) => os.getPriority(pid));
};

test('BUG-037: a take keeps its frames while the processor is full', async () => {
  const { app, page } = await launchApp({
    seedSettings: { countdown: false, source: 'screen+camera', screen: { id: 'test:screen', name: 'Test screen' }, layout: { mode: 'side' } },
  });
  await useColourScreen(page);
  const before = await priorities(app);
  const stop = fillProcessor();
  try {
    await startTake(page);
    await page.waitForTimeout(6000);
    expect((await priorities(app)).every((p) => p < NORMAL)).toBe(true);
    await page.keyboard.press('F9');
  } finally {
    stop();
  }
  const { file } = await waitForSaved(page);
  expect((await priorities(app)).filter((p) => p === NORMAL)).toHaveLength(before.filter((p) => p === NORMAL).length);
  const times = (await frameTimes(file)).filter((t) => t > 0.5);
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  expect(times.length / (times.at(-1) - times[0])).toBeGreaterThan(28);
  expect(Math.max(...gaps)).toBeLessThan(0.1);
  await closeApp(app);
});
