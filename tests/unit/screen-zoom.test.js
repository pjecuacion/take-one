/*
 * Purpose: zoom to the mouse (0.15.0, R94): which part of the screen is shown.
 * Expected: the part is always inside the screen and has its shape; what's under the mouse stays put
 *   while zooming in; small moves do nothing and bigger ones glide; no jump when the key is pressed
 *   halfway or after a hiccup; zoomed out is exactly the whole screen.
 * Related bug/lesson: none.
 * Preconditions: none.
 */
import { describe, expect, it } from 'vitest';
import { createScreenZoom, screenPart } from '../../src/renderer/scene/screen-zoom.js';

const SIZE = { w: 2560, h: 1440 };
const FRAME = 1000 / 30;

/** Runs frames; plan(ms) → { amount, mouse }. Answers the shown part of each frame. */
function play(ms, plan, zoom = createScreenZoom(), start = 0) {
  const parts = [];
  for (let t = 0; t <= ms; t += FRAME) parts.push(screenPart(SIZE, zoom(plan(t), start + t)));
  return parts;
}
const steps = (parts) => parts.slice(1).map((p, i) => Math.hypot(p.sx - parts[i].sx, p.sy - parts[i].sy, p.sw - parts[i].sw));

describe('zooming in and out', () => {
  it('is the whole screen while off, and again after zooming out', () => {
    const zoom = createScreenZoom();
    expect(zoom({ amount: 1, mouse: null }, 0)).toBeNull();
    play(600, () => ({ amount: 2, mouse: { x: 0.2, y: 0.9 } }), zoom, 100);
    expect(play(600, () => ({ amount: 1, mouse: { x: 0.2, y: 0.9 } }), zoom, 800).at(-1)).toEqual({ sx: 0, sy: 0, sw: 2560, sh: 1440 });
    expect(zoom({ amount: 1, mouse: null }, 1500)).toBeNull();
  });

  it('gets to the amount in about a third of a second', () => {
    const parts = play(400, () => ({ amount: 2, mouse: { x: 0.5, y: 0.5 } }));
    expect(parts.at(-1)).toMatchObject({ sw: 1280, sh: 720 });
    expect(parts[5].sw).toBeGreaterThan(1280);
  });

  it('keeps what is under the mouse in place while zooming in', () => {
    const mouse = { x: 0.6, y: 0.4 };
    for (const p of play(400, () => ({ amount: 2, mouse }))) {
      expect((mouse.x * SIZE.w - p.sx) / p.sw).toBeCloseTo(0.6, 2);
      expect((mouse.y * SIZE.h - p.sy) / p.sh).toBeCloseTo(0.4, 2);
    }
  });

  it('zooms to the middle when the mouse is on another monitor', () => {
    expect(play(400, () => ({ amount: 2, mouse: null })).at(-1)).toEqual({ sx: 640, sy: 360, sw: 1280, sh: 720 });
  });

  it("doesn't jump when the key is pressed halfway", () => {
    const parts = play(900, (t) => ({ amount: t < 150 || t > 280 ? 2.5 : 1, mouse: { x: 0.8, y: 0.3 } }));
    const smooth = Math.max(...steps(play(900, () => ({ amount: 2.5, mouse: { x: 0.8, y: 0.3 } }))));
    expect(Math.max(...steps(parts))).toBeLessThan(smooth * 1.3);
  });
});

describe('following the mouse', () => {
  const at = (x, y = 0.5) => ({ amount: 2, mouse: { x, y } });

  it('stays still for small moves', () => {
    const parts = play(3000, (t) => at(0.5 + (t > 500 ? 0.12 * Math.sin(t / 90) : 0)));
    expect(Math.max(...steps(parts.slice(20)))).toBeLessThan(0.01);
  });

  it('glides over when the mouse gets near the edge, and keeps it in view', () => {
    const parts = play(2500, (t) => at(t < 600 ? 0.5 : 0.8));
    const last = parts.at(-1);
    expect((0.8 * SIZE.w - last.sx) / last.sw).toBeCloseTo(0.8, 1);
    expect(Math.max(...steps(parts.slice(19)))).toBeLessThan(SIZE.w * 0.04); // no jolt
  });

  it('never shows anything past the edge, wherever the mouse goes', () => {
    for (const amount of [1.5, 2, 2.5]) {
      const parts = play(6000, (t) => ({ amount, mouse: { x: 0.5 + 0.5 * Math.sin(t / 170), y: 0.5 + 0.5 * Math.cos(t / 230) } }));
      for (const p of parts) {
        expect(Math.min(p.sx, p.sy)).toBeGreaterThanOrEqual(0);
        expect(p.sx + p.sw).toBeLessThanOrEqual(SIZE.w + 1e-6);
        expect(p.sy + p.sh).toBeLessThanOrEqual(SIZE.h + 1e-6);
        expect(p.sw / p.sh).toBeCloseTo(16 / 9, 6);
      }
    }
  });

  it('carries on gently after a hiccup', () => {
    const zoom = createScreenZoom();
    const before = play(800, () => at(0.3), zoom).at(-1);
    const after = screenPart(SIZE, zoom(at(0.95), 5000));
    expect(after.sx - before.sx).toBeLessThan(SIZE.w * 0.1);
  });
});
