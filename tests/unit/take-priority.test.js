/*
 * Purpose: Take One goes first while a take is recorded, and only then (R131).
 * Expected: raise() lifts every ordinary process, also ones that start later, and leaves higher ones
 *   alone; lower() puts each back; a process that has closed never breaks a take.
 * Related bug/lesson: BUG-037.
 * Preconditions: none (Windows is a stand-in, the clock is fake).
 */
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createTakePriority } from '../../src/main/take-priority.js';

const RAISED = -7;
let running;
let priority;

beforeEach(() => {
  vi.useFakeTimers();
  running = new Map([[1, 0], [2, 0], [3, -7], [4, -14]]);
  const check = (pid) => { if (!running.has(pid)) throw new Error('no such process'); };
  priority = createTakePriority({
    pids: () => [...running.keys()],
    get: (pid) => { check(pid); return running.get(pid); },
    set: (pid, to) => { check(pid); running.set(pid, to); },
  });
});
afterEach(() => { priority.lower(); vi.useRealTimers(); });

test('a take lifts ordinary processes, and the end of it puts them back', () => {
  priority.raise();
  expect([...running.values()]).toEqual([RAISED, RAISED, -7, -14]);
  priority.lower();
  expect([...running.values()]).toEqual([0, 0, -7, -14]);
});

test('a process that starts during the take is lifted too, and nothing is after it', () => {
  priority.raise();
  running.set(5, 0);
  vi.advanceTimersByTime(2000);
  expect(running.get(5)).toBe(RAISED);
  priority.lower();
  running.set(6, 0);
  vi.advanceTimersByTime(10_000);
  expect([running.get(5), running.get(6)]).toEqual([0, 0]);
});

test('a process that closes, or one Windows refuses, never breaks a take', () => {
  const pids = [1, 99];
  const set = vi.fn((pid) => { if (pid === 99) throw new Error('access denied'); });
  const p = createTakePriority({ pids: () => pids, get: () => 0, set });
  expect(() => { p.raise(); p.lower(); }).not.toThrow();
  priority.raise();
  running.delete(1);
  expect(() => priority.lower()).not.toThrow();
  expect(running.get(2)).toBe(0);
});
