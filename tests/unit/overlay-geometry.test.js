/*
 * Purpose: overlay geometry: hit tests, handles, resizing and screen ↔ canvas mapping.
 * Expected: the plan's exact values; the front overlay wins; hidden ones are skipped; a laser frame
 *   is only hit on its border; resizing keeps the far corner fixed and a minimum size; lost
 *   overlays are pulled back onto the canvas (R12, R15).
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import {
  canvasScale, clampOnCanvas, handlesFor, hitHandle, hitTest, resizeBox, toCanvasPoint,
} from '../../src/renderer/overlays/geometry.js';

const OUT = { w: 1920, h: 1080 };
const box = (id, x, y, w = 100, h = 100, extra = {}) => ({ id, type: 'box', visible: true, x, y, w, h, ...extra });
const arrow = { id: 'ar', type: 'arrow', visible: true, x1: 0, y1: 100, x2: 400, y2: 100, thickness: 14 };

describe('hit tests', () => {
  it('hit picks the front one', () => expect(hitTest([box('back', 0, 0), box('front', 50, 50)], { x: 60, y: 60 })).toBe('front'));
  it('hidden overlays are not hit', () => {
    expect(hitTest([box('back', 0, 0), box('front', 50, 50, 100, 100, { visible: false })], { x: 60, y: 60 })).toBe('back');
  });
  it('arrow: 10 px off hits, 30 px off misses', () => {
    expect(hitTest([arrow], { x: 200, y: 110 })).toBe('ar');
    expect(hitTest([arrow], { x: 200, y: 130 })).toBeNull();
  });
  it('corner of an ellipse box misses', () => {
    const ellipse = { id: 'e', type: 'ellipse', visible: true, x: 0, y: 0, w: 100, h: 100 };
    expect(hitTest([ellipse], { x: 50, y: 50 })).toBe('e');
    expect(hitTest([ellipse], { x: 3, y: 3 })).toBeNull();
  });
  it('a circle laser frame is only hit on its ring (R37)', () => {
    const ring = { id: 'r', type: 'laser', shape: 'circle', visible: true, x: 0, y: 0, w: 400, h: 400, thickness: 10 };
    expect(hitTest([ring], { x: 200, y: 4 })).toBe('r'); // on the ring (top)
    expect(hitTest([ring], { x: 200, y: 200 })).toBeNull(); // the middle
    expect(hitTest([ring], { x: 10, y: 10 })).toBeNull(); // the corner of its box
  });
  it('a laser frame is only hit on its border', () => {
    const laser = { id: 'l', type: 'laser', visible: true, x: 24, y: 24, w: 1872, h: 1032, thickness: 10 };
    expect(hitTest([laser], { x: 26, y: 500 })).toBe('l');
    expect(hitTest([laser], { x: 960, y: 540 })).toBeNull();
  });
});

describe('handles and resizing', () => {
  it('arrow handles are its two ends', () => {
    expect(handlesFor(arrow)).toEqual([{ name: 'p1', x: 0, y: 100 }, { name: 'p2', x: 400, y: 100 }]);
  });
  it('finds the corner handle near a point', () => expect(hitHandle(box('b', 0, 0), { x: 104, y: 97 }, 8)).toBe('se'));
  it('se drag grows w/h, x/y fixed', () => {
    expect(resizeBox({ x: 10, y: 10, w: 100, h: 50 }, 'se', { x: 210, y: 110 })).toEqual({ x: 10, y: 10, w: 200, h: 100 });
  });
  it('nw drag moves x/y, se corner fixed', () => {
    expect(resizeBox({ x: 10, y: 10, w: 100, h: 50 }, 'nw', { x: 0, y: 0 })).toEqual({ x: 0, y: 0, w: 110, h: 60 });
  });
  it('keepRatio keeps the w/h ratio', () => {
    const r = resizeBox({ x: 0, y: 0, w: 200, h: 100 }, 'se', { x: 400, y: 120 }, { keepRatio: true });
    expect(r.w / r.h).toBeCloseTo(2);
    expect(r.w).toBe(400);
  });
  it('dragging past the far corner stops at min 20', () => {
    expect(resizeBox({ x: 100, y: 100, w: 50, h: 50 }, 'se', { x: 0, y: 0 })).toEqual({ x: 100, y: 100, w: 20, h: 20 });
  });
});

describe('screen ↔ canvas', () => {
  const rect = { left: 100, top: 50, width: 960, height: 540 };
  it('landscape in 960×540 at (100,50)', () => expect(toCanvasPoint({ x: 580, y: 320 }, rect, OUT)).toEqual({ x: 960, y: 540 }));
  it('portrait with side bars', () => {
    expect(toCanvasPoint({ x: 428.125, y: 50 }, rect, { w: 1080, h: 1920 })).toEqual({ x: 0, y: 0 });
  });
  it('canvas pixels per screen pixel', () => expect(canvasScale(rect, OUT)).toBe(2));
  it('clampOnCanvas pulls a lost box back', () => {
    expect(clampOnCanvas(box('b', 5000, 500), OUT).x).toBe(1880);
    expect(clampOnCanvas(box('b', -500, 500), OUT).x).toBe(-60);
    expect(clampOnCanvas(box('b', 100, 100), OUT).x).toBe(100);
  });
});
