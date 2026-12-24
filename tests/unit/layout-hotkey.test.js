/*
 * Purpose: Ctrl+Alt+K is held only while the layout can be used (R86).
 * Expected: registered once, given back when not needed, and a key another app has is reported.
 * Related bug/lesson: none.
 * Preconditions: none (a stand-in for Electron's globalShortcut).
 */
import { expect, it, vi } from 'vitest';
import { createLayoutHotkey, LAYOUT_KEY } from '../../src/main/layout-hotkey.js';

const make = (free = true) => {
  const shortcuts = { register: vi.fn(() => free), unregister: vi.fn() };
  const onPress = vi.fn();
  return { shortcuts, onPress, key: createLayoutHotkey({ shortcuts, onPress }) };
};

it('takes the key once and gives it back', () => {
  const { shortcuts, onPress, key } = make();
  expect(key.set(true)).toBe(true);
  expect(key.set(true)).toBe(true);
  expect(shortcuts.register).toHaveBeenCalledTimes(1);
  expect(shortcuts.register).toHaveBeenCalledWith(LAYOUT_KEY, onPress);
  expect(key.set(false)).toBe(true);
  expect(shortcuts.unregister).toHaveBeenCalledTimes(1);
  expect(key.set(true)).toBe(true);
  expect(shortcuts.register).toHaveBeenCalledTimes(2);
});
it('says so when another app has the key, and never gives back what it does not hold', () => {
  const { shortcuts, key } = make(false);
  expect(key.set(true)).toBe(false);
  expect(key.set(false)).toBe(true);
  expect(shortcuts.unregister).not.toHaveBeenCalled();
});
