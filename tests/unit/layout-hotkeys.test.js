/*
 * Purpose: Ctrl+Alt+J and Ctrl+Alt+K are held only while the layouts can be used (R86, R88).
 * Expected: each is taken once and given back when not needed; a key another app has is named, and
 *   the other one still works.
 * Related bug/lesson: none.
 * Preconditions: none (a stand-in for Electron's globalShortcut).
 */
import { expect, it, vi } from 'vitest';
import { createLayoutHotkeys } from '../../src/main/layout-hotkeys.js';

const make = (taken = []) => {
  const shortcuts = { register: vi.fn((key) => !taken.includes(key)), unregister: vi.fn() };
  const onPress = vi.fn();
  return { shortcuts, onPress, keys: createLayoutHotkeys({ shortcuts, onPress }) };
};

it('takes both keys once, says which was pressed, and gives them back', () => {
  const { shortcuts, onPress, keys } = make();
  expect(keys.set(true)).toEqual([]);
  expect(keys.set(true)).toEqual([]);
  expect(shortcuts.register).toHaveBeenCalledTimes(2);
  for (const [, press] of shortcuts.register.mock.calls) press();
  expect(onPress.mock.calls).toEqual([['just-you'], ['side-bubble']]);
  expect(keys.set(false)).toEqual([]);
  expect(shortcuts.unregister).toHaveBeenCalledTimes(2);
  keys.set(true);
  expect(shortcuts.register).toHaveBeenCalledTimes(4);
});
it('names a key another app has, and never gives back what it does not hold', () => {
  const { shortcuts, keys } = make(['Control+Alt+K']);
  expect(keys.set(true)).toEqual(['Ctrl+Alt+K']);
  keys.set(false);
  expect(shortcuts.unregister.mock.calls).toEqual([['Control+Alt+J']]);
});
