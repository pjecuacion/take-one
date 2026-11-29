/*
 * Purpose: long files go through the AI voice model in pieces (R69), and the pieces join
 *   without a seam.
 * Expected: a short file is one piece; long files get 20 s pieces that overlap by at least 2 s,
 *   cover every frame and end exactly at the end; where two pieces overlap the new one fades in
 *   over 1 s in the middle of the overlap (0 before, 1 after, rising in between).
 * Related bug/lesson: LESSON-012 (blending finished sound made a 1.6 dB dip; blend the features).
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { blendWeight, pieceStarts } from '../../src/main/enhance/worker/sidon-model.js';

describe('where the pieces start', () => {
  it('uses one piece when the file fits', () => {
    expect(pieceStarts(10)).toEqual([0]);
    expect(pieceStarts(1000)).toEqual([0]);
  });

  it('covers a long file with overlapping 20 s pieces that end at the end', () => {
    for (const n of [1001, 1900, 2500, 50 * 60 * 30]) { // up to 30 minutes
      const starts = pieceStarts(n);
      expect(starts[0]).toBe(0);
      expect(starts.at(-1) + 1000).toBe(n);
      for (let i = 1; i < starts.length; i++) {
        expect(starts[i - 1] + 1000 - starts[i], `overlap at piece ${i} of n=${n}`).toBeGreaterThanOrEqual(100);
      }
    }
  });
});

describe('how the pieces are blended', () => {
  it('takes the new piece fully when there is no overlap', () => {
    expect(blendWeight(0, 0)).toBe(1);
  });

  it('fades the new piece in over 50 frames in the middle of a 100-frame overlap', () => {
    expect(blendWeight(0, 100)).toBe(0);
    expect(blendWeight(24, 100)).toBe(0);
    expect(blendWeight(25, 100)).toBe(0);
    expect(blendWeight(50, 100)).toBeCloseTo(0.5);
    expect(blendWeight(75, 100)).toBe(1);
    expect(blendWeight(500, 100)).toBe(1);
  });

  it('rises steadily and fits a short overlap', () => {
    const w = Array.from({ length: 120 }, (_, t) => blendWeight(t, 100));
    expect(w.every((v, i) => i === 0 || v >= w[i - 1])).toBe(true);
    const short = Array.from({ length: 30 }, (_, t) => blendWeight(t, 20));
    expect(short[0]).toBe(0);
    expect(short[20]).toBe(1);
  });
});
