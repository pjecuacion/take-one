/*
 * Purpose: the 3-2-1 countdown timing (R17).
 * Expected: ticks 3, 2, 1 one second apart, then done at 3000 ms; cancel stops it.
 * Related bug/lesson: none.
 * Preconditions: fake timers (no real waiting).
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { startCountdown } from '../../src/renderer/recording/countdown.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('ticks 3, 2, 1, then done at 3000 ms', () => {
  const ticks = [];
  const done = vi.fn();
  startCountdown(3, (n) => ticks.push(n), done);
  expect(ticks).toEqual([3]);
  vi.advanceTimersByTime(2000);
  expect(ticks).toEqual([3, 2, 1]);
  expect(done).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1000);
  expect(done).toHaveBeenCalledTimes(1);
});
it('cancel at 1500 ms → done never called', () => {
  const done = vi.fn();
  const cancel = startCountdown(3, () => {}, done);
  vi.advanceTimersByTime(1500);
  cancel();
  vi.advanceTimersByTime(5000);
  expect(done).not.toHaveBeenCalled();
});
