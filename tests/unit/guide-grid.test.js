/*
 * Purpose: the 3×3 grid lines drawn over the preview (R53).
 * Expected: four lines at thirds of the layer (two up-and-down, two across) in every shape;
 *   drawGrid strokes those lines twice (a faint dark edge, then the white line) and leaves the
 *   canvas settings as it found them.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions and a fake canvas context).
 */
import { describe, expect, it } from 'vitest';
import { drawGrid, thirdsLines } from '../../src/renderer/overlays/guide-grid.js';

describe('thirdsLines', () => {
  it('splits a 16:9 layer into thirds', () => {
    expect(thirdsLines(1920, 1080)).toEqual([
      { x1: 640, y1: 0, x2: 640, y2: 1080 },
      { x1: 1280, y1: 0, x2: 1280, y2: 1080 },
      { x1: 0, y1: 360, x2: 1920, y2: 360 },
      { x1: 0, y1: 720, x2: 1920, y2: 720 },
    ]);
  });

  it.each([
    ['9:16', 1080, 1920],
    ['1:1', 1080, 1080],
    ['4:5', 1080, 1350],
    ['an odd preview size', 733, 412],
  ])('puts the lines at thirds in %s', (_name, w, h) => {
    const [v1, v2, h1, h2] = thirdsLines(w, h);
    expect([v1.x1, v2.x1]).toEqual([Math.round(w / 3), Math.round((2 * w) / 3)]);
    expect([h1.y1, h2.y1]).toEqual([Math.round(h / 3), Math.round((2 * h) / 3)]);
    expect([v1.y2, h1.x2]).toEqual([h, w]); // each line crosses the whole layer
  });
});

describe('drawGrid', () => {
  function fakeContext() {
    const calls = [];
    const ctx = {
      strokeStyle: '#000', lineWidth: 1,
      save: () => calls.push(['save']),
      restore: () => calls.push(['restore']),
      beginPath: () => calls.push(['beginPath']),
      moveTo: (x, y) => calls.push(['moveTo', x, y]),
      lineTo: (x, y) => calls.push(['lineTo', x, y]),
      stroke: () => calls.push(['stroke', ctx.strokeStyle, ctx.lineWidth]),
    };
    return { ctx, calls };
  }

  it('draws the four lines twice: a dark edge, then the white line', () => {
    const { ctx, calls } = fakeContext();
    drawGrid(ctx, 1920, 1080, 2);
    const strokes = calls.filter((c) => c[0] === 'stroke');
    expect(strokes).toHaveLength(2);
    expect(strokes[0][2]).toBeGreaterThan(strokes[1][2]); // the edge is wider than the line
    expect(strokes[1][1]).toMatch(/^rgba\(255, 255, 255/);
    expect(calls.filter((c) => c[0] === 'moveTo')).toHaveLength(8);
  });

  it('scales the line width with the screen', () => {
    const one = fakeContext();
    const two = fakeContext();
    drawGrid(one.ctx, 300, 300, 1);
    drawGrid(two.ctx, 300, 300, 2);
    const width = (calls) => calls.filter((c) => c[0] === 'stroke')[1][2];
    expect(width(two.calls)).toBe(2 * width(one.calls));
  });

  it('leaves the canvas settings as they were (save first, restore last)', () => {
    const { ctx, calls } = fakeContext();
    drawGrid(ctx, 300, 300, 1);
    expect(calls[0]).toEqual(['save']);
    expect(calls.at(-1)).toEqual(['restore']);
  });
});
