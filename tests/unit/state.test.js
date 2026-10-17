/*
 * Purpose: app state changes, change events and the delayed save.
 * Expected: subscribers see each new state; quick changes are saved once, 500 ms after the last;
 *   flush saves right away; old state objects are never changed.
 * Related bug/lesson: none.
 * Preconditions: fake timers (no real waiting).
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createState, patch } from '../../src/renderer/state.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it('update notifies subscribers with the new state', () => {
  const state = createState({ a: 1 }, () => {});
  const seen = [];
  state.subscribe((s) => seen.push(s.a));
  state.update(patch({ a: 2 }));
  expect(seen).toEqual([2]);
});
it('three quick updates → one save, with the last state, after 500 ms', () => {
  const save = vi.fn();
  const state = createState({ a: 0 }, save);
  [1, 2, 3].forEach((a) => state.update(patch({ a })));
  vi.advanceTimersByTime(499);
  expect(save).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(save).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenCalledWith({ a: 3 });
});
it('flush saves right away', () => {
  const save = vi.fn();
  const state = createState({ a: 0 }, save);
  state.update(patch({ a: 1 }));
  state.flush();
  expect(save).toHaveBeenCalledWith({ a: 1 });
  vi.advanceTimersByTime(1000);
  expect(save).toHaveBeenCalledTimes(1);
});
it('update never mutates the previous state object', () => {
  const first = { a: 1 };
  const state = createState(first, () => {});
  state.update(patch({ a: 2 }));
  expect(first.a).toBe(1);
  expect(state.get()).not.toBe(first);
});
