/*
 * Purpose: the record button's state machine and the timer text.
 * Expected: every transition in the plan's table, including Esc never stopping a take and
 *   presses during saving being ignored (R16–R18, Review Focus 2).
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { formatElapsed, recordReducer } from '../../src/renderer/recording/record-state.js';

const go = (phase, event) => recordReducer({ phase, error: null }, event);

it.each([
  ['idle', { type: 'press', countdownOn: true }, 'countdown', 'start-countdown'],
  ['idle', { type: 'press', countdownOn: false }, 'recording', 'start-recording'],
  ['countdown', { type: 'press' }, 'idle', 'cancel-countdown'],
  ['countdown', { type: 'cancel' }, 'idle', 'cancel-countdown'],
  ['countdown', { type: 'countdown-done' }, 'recording', 'start-recording'],
  ['recording', { type: 'press' }, 'saving', 'stop-recording'],
  ['recording', { type: 'cancel' }, 'recording', null],
  ['recording', { type: 'failed', message: 'unplugged' }, 'saving', 'stop-recording'],
  ['recording', { type: 'start-failed', message: 'x' }, 'idle', null],
  ['saving', { type: 'press' }, 'saving', null],
  ['saving', { type: 'saved' }, 'idle', null],
  ['saving', { type: 'save-failed', message: 'x' }, 'idle', null],
  ['saving', { type: 'start-failed', message: 'x' }, 'idle', null],
])('%s + %o → %s / %s', (from, event, to, effect) => {
  const result = go(from, event);
  expect(result.state.phase).toBe(to);
  expect(result.effect).toBe(effect);
});

it('ignored events return the same state object', () => {
  const state = { phase: 'saving', error: null };
  expect(recordReducer(state, { type: 'press' }).state).toBe(state);
});
it('failed keeps its message for after saving', () => {
  const saving = go('recording', { type: 'failed', message: 'unplugged' }).state;
  expect(saving.error).toBe('unplugged');
  expect(recordReducer(saving, { type: 'saved' }).state.error).toBe('unplugged');
});
it.each([[0, '00:00'], [65_000, '01:05'], [3_723_000, '1:02:03']])('formatElapsed(%i) = %s', (ms, text) => {
  expect(formatElapsed(ms)).toBe(text);
});
