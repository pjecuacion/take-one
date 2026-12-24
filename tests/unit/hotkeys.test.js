/*
 * Purpose: the keys that work from any app are held only while they can be used (R86, R88, R94, R103).
 * Expected: each is taken once and given back when no longer wanted; a key can change what it does; a
 *   key another app has is named and the others still work; a bad key is never asked for.
 * Related bug/lesson: none.
 * Preconditions: none (a stand-in for Electron's globalShortcut).
 */
import { expect, it, vi } from 'vitest';
import { createHotkeys } from '../../src/main/hotkeys.js';

const J = { key: 'Control+1', action: 'layout-camera' };
const K = { key: 'Control+Alt+K', action: 'layout-next' };
const make = (taken = []) => {
  const shortcuts = { register: vi.fn((key) => !taken.includes(key)), unregister: vi.fn() };
  const onPress = vi.fn();
  return { shortcuts, onPress, hold: createHotkeys({ shortcuts, onPress }) };
};

it('takes the keys once, says which was pressed, and gives them back', () => {
  const { shortcuts, onPress, hold } = make();
  expect(hold([J, K])).toEqual([]);
  expect(hold([J, K])).toEqual([]);
  expect(shortcuts.register).toHaveBeenCalledTimes(2);
  for (const [, press] of shortcuts.register.mock.calls) press();
  expect(onPress.mock.calls).toEqual([['layout-camera'], ['layout-next']]);
  hold([K]);
  expect(shortcuts.unregister.mock.calls).toEqual([['Control+1']]);
  hold([J, K]);
  expect(shortcuts.register).toHaveBeenCalledTimes(3);
});

it('lets a held key do something else', () => {
  const { shortcuts, onPress, hold } = make();
  hold([J]);
  hold([{ ...J, action: 'scene:a' }]);
  shortcuts.register.mock.calls[0][1]();
  expect(onPress).toHaveBeenCalledWith('scene:a');
});

it('names a key another app has, and never gives back what it does not hold', () => {
  const { shortcuts, hold } = make(['Control+Alt+K']);
  expect(hold([J, K])).toEqual(['Control+Alt+K']);
  hold([]);
  expect(shortcuts.unregister.mock.calls).toEqual([['Control+1']]);
});

it('never asks Windows for a bad key', () => {
  const { shortcuts, hold } = make();
  hold([{ key: 'A', action: 'x' }, { key: 'F9', action: 'y' }, { key: 'nonsense', action: 'z' }]);
  expect(shortcuts.register).not.toHaveBeenCalled();
});
