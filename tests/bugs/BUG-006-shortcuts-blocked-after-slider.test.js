/*
 * Purpose: BUG-006. Overlay shortcuts must keep working after touching a slider, checkbox or
 *   colour picker in the settings panel.
 * Expected: Ctrl+Z, Delete, Esc and arrow keys work when focus is on those controls; text boxes
 *   still keep their keys; a slider keeps its own arrow keys.
 * Related bug/lesson: BUG-006 (every <input> counted as typing).
 * Preconditions: none (pure function).
 */
import { expect, it } from 'vitest';
import { keyToCommand } from '../../src/renderer/overlays/keys.js';

const k = (key, o = {}) => keyToCommand({ key, ctrlKey: false, shiftKey: false, targetTag: 'INPUT', ...o });

it('undo after dragging a slider', () => expect(k('z', { ctrlKey: true, targetType: 'range' })).toEqual({ type: 'undo' }));
it('delete after ticking a checkbox', () => expect(k('Delete', { targetType: 'checkbox' })).toEqual({ type: 'remove' }));
it('Esc after picking a colour', () => expect(k('Escape', { targetType: 'color' })).toEqual({ type: 'deselect' }));
it('text boxes keep their keys', () => {
  expect(k('Delete', { targetType: 'text' })).toBeNull();
  expect(k('Delete', { targetTag: 'TEXTAREA' })).toBeNull();
});
it('a slider keeps its arrow keys', () => expect(k('ArrowRight', { targetType: 'range' })).toBeNull());
