/*
 * Purpose: overlay defaults and pure list changes.
 * Expected: new overlays are centred and named; layer moves, duplicates and updates behave as the
 *   plan says and never change the input list; ids keep counting up across both formats (R7–R13).
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import {
  addOverlay, createOverlay, duplicateOverlay, moveLayer, nextOverlayNumber, removeOverlay, toggleVisible, updateOverlay,
} from '../../src/renderer/overlays/model.js';

const OUT = { w: 1920, h: 1080 };
const ids = (list) => list.map((o) => o.id);
const three = () => ['a', 'b', 'c'].map((id, i) => ({ id, type: 'box', x: 0, y: 0, w: 10, h: 10, name: `Box ${i + 1}` }));

describe('createOverlay', () => {
  it('new box is centred', () => {
    const b = createOverlay('box', OUT, 1);
    expect(b).toMatchObject({ id: 'ov_1', name: 'Box 1', visible: true, opacity: 1 });
    expect(b.x + b.w / 2).toBe(960);
    expect(b.y + b.h / 2).toBe(540);
  });
  it('a preset can rename and reshape it', () => {
    expect(createOverlay('box', OUT, 4, { label: 'Square', w: 320, h: 320, radius: 0 })).toMatchObject({ name: 'Square 4', w: 320, x: 800 });
  });
  it('arrow starts as a centred horizontal line', () => {
    expect(createOverlay('arrow', OUT, 2)).toMatchObject({ x1: 760, y1: 540, x2: 1160, y2: 540 });
  });
  it('laser frame hugs the whole picture', () => {
    expect(createOverlay('laser', OUT, 3)).toMatchObject({ x: 24, y: 24, w: 1872, h: 1032, style: 'rainbow' });
  });
  it('image keeps its shape and is at most 40% wide', () => {
    const img = createOverlay('image', OUT, 5, { src: 'app://images/a.png', naturalW: 2000, naturalH: 1000 });
    expect(img).toMatchObject({ w: 768, h: 384 });
  });
});

describe('list changes', () => {
  it('add puts the new one in front', () => expect(ids(addOverlay(three(), { id: 'd' }))).toEqual(['a', 'b', 'c', 'd']));
  it('move up, and the front one stays put', () => {
    const once = moveLayer(three(), 'b', 'up');
    expect(ids(once)).toEqual(['a', 'c', 'b']);
    expect(ids(moveLayer(once, 'b', 'up'))).toEqual(['a', 'c', 'b']);
    expect(ids(moveLayer(three(), 'a', 'down'))).toEqual(['a', 'b', 'c']);
  });
  it('duplicate sits right above, offset 40', () => {
    const list = duplicateOverlay(three(), 'a', 'ov_9');
    expect(ids(list)).toEqual(['a', 'ov_9', 'b', 'c']);
    expect(list[1]).toMatchObject({ x: 40, y: 40, name: 'Box 9' });
  });
  it('update, remove and toggle do not change the input', () => {
    const list = three();
    updateOverlay(list, 'a', { x: 5 });
    removeOverlay(list, 'a');
    toggleVisible(list, 'a');
    expect(list).toEqual(three());
    expect(updateOverlay(list, 'a', { x: 5 })[0].x).toBe(5);
    expect(toggleVisible([{ id: 'a', visible: true }], 'a')[0].visible).toBe(false);
  });
  it('next number', () => {
    expect(nextOverlayNumber([[{ id: 'ov_3' }], [{ id: 'ov_7' }]])).toBe(8);
    expect(nextOverlayNumber([[], []])).toBe(1);
  });
});
