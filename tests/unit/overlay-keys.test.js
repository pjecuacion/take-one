/*
 * Purpose: keyboard shortcuts for overlays (R12).
 * Expected: Delete/Backspace remove; arrows nudge 1 px (Shift 10); Ctrl+Z undo; Ctrl+Y and
 *   Ctrl+Shift+Z redo; Ctrl+D duplicate; Esc deselect; keys typed in a text box are left alone,
 *   but sliders, checkboxes and colour pickers don't block shortcuts.
 * Related bug/lesson: BUG-006.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { keyToCommand } from '../../src/renderer/overlays/keys.js';

const k = (key, o = {}) => keyToCommand({ key, ctrlKey: false, shiftKey: false, targetTag: 'BODY', ...o });

it('Delete and Backspace remove', () => {
  expect(k('Delete')).toEqual({ type: 'remove' });
  expect(k('Backspace')).toEqual({ type: 'remove' });
});
it('arrows nudge 1, Shift 10', () => {
  expect(k('ArrowLeft')).toEqual({ type: 'nudge', dx: -1, dy: 0 });
  expect(k('ArrowUp', { shiftKey: true })).toEqual({ type: 'nudge', dx: 0, dy: -10 });
});
it('undo, redo, duplicate', () => {
  expect(k('z', { ctrlKey: true }).type).toBe('undo');
  expect(k('y', { ctrlKey: true }).type).toBe('redo');
  expect(k('Z', { ctrlKey: true, shiftKey: true }).type).toBe('redo');
  expect(k('d', { ctrlKey: true }).type).toBe('duplicate');
});
it('Esc deselects', () => expect(k('Escape')).toEqual({ type: 'deselect' }));
it('typing in a text box is left alone', () => {
  expect(k('Delete', { targetTag: 'TEXTAREA' })).toBeNull();
  expect(k('z', { ctrlKey: true, targetTag: 'INPUT', targetType: 'text' })).toBeNull();
  expect(k('Delete', { targetTag: 'SELECT' })).toBeNull();
});
it('shortcuts still work after touching a slider, checkbox or colour (BUG-006)', () => {
  expect(k('z', { ctrlKey: true, targetTag: 'INPUT', targetType: 'range' })).toEqual({ type: 'undo' });
  expect(k('Delete', { targetTag: 'INPUT', targetType: 'checkbox' })).toEqual({ type: 'remove' });
  expect(k('Escape', { targetTag: 'INPUT', targetType: 'color' })).toEqual({ type: 'deselect' });
  expect(k('ArrowLeft', { targetTag: 'INPUT', targetType: 'checkbox' })).toEqual({ type: 'nudge', dx: -1, dy: 0 });
});
it('arrow keys on a slider move the slider, not the overlay', () => {
  expect(k('ArrowLeft', { targetTag: 'INPUT', targetType: 'range' })).toBeNull();
});
it('other keys do nothing', () => expect(k('a')).toBeNull());
