/*
 * Purpose: BUG-003. Closing the window must always let the app quit, even if a closing step fails.
 * Expected: when one step throws (e.g. saving settings on a full disk), the next steps still run
 *   and "ready to quit" is still sent, exactly once.
 * Related bug/lesson: BUG-003.
 * Preconditions: none (pure function, console.error silenced).
 */
import { afterEach, expect, it, vi } from 'vitest';
import { closeSafely } from '../../src/renderer/app-closing.js';

afterEach(() => vi.restoreAllMocks());

it('ready-to-quit is sent even when a step throws', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const done = vi.fn();
  const later = vi.fn();
  await closeSafely([async () => { throw new Error('disk full'); }, later], done);
  expect(later).toHaveBeenCalledTimes(1);
  expect(done).toHaveBeenCalledTimes(1);
});
it('runs the steps in order when all is well', async () => {
  const order = [];
  await closeSafely([async () => order.push('stop take'), async () => order.push('save settings')], () => order.push('quit'));
  expect(order).toEqual(['stop take', 'save settings', 'quit']);
});
