/*
 * Purpose: which keys can be chosen for scenes, layouts and zoom (R103).
 * Expected: Ctrl or Alt with a letter or number, or an F key; F8, F9, F12 alone, Alt+F4 and plain keys
 *   are refused with a reason; presses are read by their place on the keyboard; labels are readable.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { isCommonKey, keyFromEvent, keyLabel, keyProblem } from '../../src/shared/key-names.js';

const press = (code, ...held) => keyFromEvent({ code, ctrlKey: held.includes('c'), altKey: held.includes('a'), shiftKey: held.includes('s') });

it('reads a key press', () => {
  expect(press('Digit1', 'c', 'a')).toBe('Control+Alt+1');
  expect(press('KeyQ', 'a', 's')).toBe('Alt+Shift+Q');
  expect(press('Numpad3', 'c')).toBe('Control+num3');
  expect(press('F5')).toBe('F5');
  expect(press('ControlLeft', 'c')).toBeNull();
  expect(press('AltRight', 'a')).toBeNull();
});
it('allows useful keys', () => {
  for (const key of ['Control+1', 'Control+Alt+1', 'Alt+Shift+Q', 'Control+num3', 'F5', 'F13', 'Control+F12']) expect(keyProblem(key), key).toBeNull();
});
it('refuses the others with a reason', () => {
  for (const key of ['A', '1', 'Shift+A', 'num1', 'F8', 'F9', 'Control+F9', 'F12', 'Alt+F4', 'Control+Escape', 'Alt+Control+1', 'Control', '', null, 5]) {
    expect(keyProblem(key), String(key)).toMatch(/\w/);
  }
});
it('knows which keys other apps often use, and shows them readably', () => {
  expect(['Control+1', 'F5', 'Alt+1'].map(isCommonKey)).toEqual([true, true, true]);
  expect(isCommonKey('Control+Alt+1')).toBe(false);
  expect(keyLabel('Control+Alt+num1')).toBe('Ctrl+Alt+Num 1');
});
