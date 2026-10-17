/*
 * Purpose: BUG-014. Overlays added in 1:1 or 4:5 must each get their own id.
 * Expected: a box, a star and a duplicate added in 1:1 have three different ids, and they don't
 *   reuse ids from other shapes.
 * Related bug/lesson: BUG-014 (ids were counted from the 16:9 and 9:16 lists only).
 * Preconditions: real app state with a do-nothing save; fake text measure.
 */
import { expect, it } from 'vitest';
import { createOverlayActions } from '../../src/renderer/overlays/actions.js';
import { createHistory } from '../../src/renderer/overlays/history.js';
import { createState, patch } from '../../src/renderer/state.js';
import { defaultSettings } from '../../src/shared/settings-schema.js';

it('overlays added in 1:1 get different ids', () => {
  const state = createState(defaultSettings('x'), () => {});
  const actions = createOverlayActions({ state, history: createHistory(), measure: (t) => t.length * 10 });
  actions.add('arrow'); // ov_1 in 16:9
  state.update(patch({ format: 'square' }));
  actions.add('box');
  const star = actions.add('star');
  actions.duplicate(star.id);
  const ids = [...state.get().overlays.landscape, ...state.get().overlays.square].map((o) => o.id);
  expect(new Set(ids).size).toBe(4);
});
