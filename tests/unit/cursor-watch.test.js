/*
 * Purpose: where the mouse is on the recorded monitor, for zoom to the mouse (0.15.0, R94).
 * Expected: 0…1 of that monitor, also when it's left of or below the main one or Windows is set to
 *   125% or 150%; nothing while the mouse is on another monitor; it only runs while zoomed.
 * Related bug/lesson: none.
 * Preconditions: none (stand-in for Electron's screen module, fake timers). The monitors are laid out
 *   like Prince's; Electron gives their bounds and the mouse in the same scaled units.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createCursorWatch } from '../../src/main/cursor-watch.js';

const displays = [
  { id: 1, scaleFactor: 1.25, bounds: { x: 0, y: 0, width: 2048, height: 1152 } },
  { id: 2, scaleFactor: 1, bounds: { x: -1920, y: 280, width: 1920, height: 1080 } },
  { id: 3, scaleFactor: 1.5, bounds: { x: 343, y: 1152, width: 1280, height: 720 } },
];
let mouse;
let sent;
let watch;
beforeEach(() => {
  vi.useFakeTimers();
  sent = [];
  watch = createCursorWatch({
    screen: { getAllDisplays: () => displays, getCursorScreenPoint: () => mouse }, send: (at) => sent.push(at),
  });
});
afterEach(() => {
  watch(null);
  vi.useRealTimers();
});

it('says where the mouse is on each monitor', () => {
  mouse = { x: 1024, y: 288 };
  expect(watch('1')).toEqual({ x: 0.5, y: 0.25 });
  mouse = { x: -480, y: 820 };
  expect(watch('2')).toEqual({ x: 0.75, y: 0.5 });
  mouse = { x: 343 + 320, y: 1152 + 720 };
  expect(watch('3')).toEqual({ x: 0.25, y: 1 });
});

it('keeps sending while zoomed, and says nothing while the mouse is on another monitor', () => {
  mouse = { x: 0, y: 0 };
  watch('1');
  vi.advanceTimersByTime(1000);
  expect(sent.length).toBeGreaterThanOrEqual(29);
  sent.length = 0;
  mouse = { x: -5, y: 500 };
  vi.advanceTimersByTime(1000);
  expect(sent).toEqual([]);
  expect(watch('1')).toBeNull();
});

it('stops when zoomed out, and copes with a monitor that is gone', () => {
  mouse = { x: 10, y: 10 };
  watch('1');
  expect(watch(null)).toBeNull();
  vi.advanceTimersByTime(1000);
  expect(sent).toEqual([]);
  expect(watch('99')).toBeNull();
});
