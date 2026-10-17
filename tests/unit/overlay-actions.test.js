/*
 * Purpose: overlay commands work on the current format's list, with undo (R12–R14).
 * Expected: adding in landscape leaves portrait alone; switching format shows the other list and
 *   clears the selection; text is re-measured when it changes; undo/redo work; live updates don't
 *   add undo steps.
 * Related bug/lesson: none.
 * Preconditions: real app state with a do-nothing save; fake text measure (10 px per character).
 */
import { beforeEach, expect, it } from 'vitest';
import { createOverlayActions } from '../../src/renderer/overlays/actions.js';
import { createHistory } from '../../src/renderer/overlays/history.js';
import { layoutText } from '../../src/renderer/scene/draw-text.js';
import { createState, patch } from '../../src/renderer/state.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

const measure = (text) => text.length * 10;
let state;
let actions;
beforeEach(() => {
  state = createState(defaultSettings('x'), () => {});
  actions = createOverlayActions({ state, history: createHistory(), measure });
});

it('adding in landscape leaves portrait alone', () => {
  actions.add('box');
  expect(state.get().overlays.landscape).toHaveLength(1);
  expect(state.get().overlays.portrait).toHaveLength(0);
  expect(actions.selectedId()).toBe('ov_1');
});
it('switching format shows the other list and clears the selection', () => {
  actions.add('box');
  state.update(patch({ format: 'portrait' }));
  expect(actions.list()).toEqual([]);
  expect(actions.selectedId()).toBeNull();
});
it('text is re-measured when it changes', () => {
  const t = actions.add('text');
  actions.update(t.id, { text: 'Hello world' });
  const now = actions.list()[0];
  const expected = layoutText(now, measure);
  expect(now.w).toBeCloseTo(expected.w);
  expect(now.h).toBeCloseTo(expected.h);
  expect(now.w).toBeCloseTo(110 + 72 * 0.3 * 2);
});
it('undo brings a deleted overlay back, redo removes it again', () => {
  const b = actions.add('box');
  actions.remove(b.id);
  expect(actions.list()).toHaveLength(0);
  actions.undo();
  expect(actions.list()).toHaveLength(1);
  actions.redo();
  expect(actions.list()).toHaveLength(0);
});
it('live updates add no undo step', () => {
  const b = actions.add('box');
  actions.update(b.id, { x: 5 }, { record: false });
  actions.undo(); // goes back to before the box was added
  expect(actions.list()).toHaveLength(0);
});
it('the camera bubble moves through actions without touching the overlays (R36)', () => {
  actions.add('box');
  state.update((s) => ({ ...s, bubble: { ...s.bubble, shape: 'circle' } }));
  actions.select('camera');
  const before = actions.selected();
  expect(before).toMatchObject({ id: 'camera', type: 'bubble' });
  actions.update('camera', { x: before.x + 192 });
  expect(state.get().bubblePlace.landscape.cx).toBeCloseTo(0.6);
  expect(state.get().overlays.landscape).toHaveLength(1);
  actions.remove('camera'); // can't be deleted
  expect(actions.selected()).toMatchObject({ id: 'camera' });
});
it('ids keep counting across formats', () => {
  actions.add('box');
  state.update(patch({ format: 'portrait' }));
  expect(actions.add('star').id).toBe('ov_2');
});
