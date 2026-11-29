/*
 * Purpose: the finish after the AI voice model (R71): an EQ toward the AM8's tone, a gentle
 *   compressor, YouTube loudness and the limiter, in that order.
 * Expected: the sound is first brought to −26 LUFS (what the compressor is set for), within
 *   −20…+30 dB and to one decimal; unmeasurable sound gives null; the final chain ends with the
 *   final gain and then the limiter; the measuring pass is the same chain ending with the meter.
 * Related bug/lesson: LESSON-012 (the shoot-out and the tone match).
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { preGainDb, STUDIO_LEVEL_LUFS, STUDIO_STEPS, studioFinalFilter, studioMeasureFilter } from '../../src/shared/studio-chain.js';
import { LIMITER } from '../../src/shared/voice-chain.js';

describe('the gain before the finish', () => {
  it('brings the sound to −26 LUFS, to one decimal', () => {
    expect(STUDIO_LEVEL_LUFS).toBe(-26);
    expect(preGainDb(-20.04)).toBe(-6);
    expect(preGainDb(-37.95)).toBe(12);
  });

  it('stays within −20 and +30 dB, and gives null for sound it could not measure', () => {
    expect(preGainDb(10)).toBe(-20);
    expect(preGainDb(-70)).toBe(30);
    expect(preGainDb(null)).toBeNull();
    expect(preGainDb(-Infinity)).toBeNull();
  });
});

describe('the finish', () => {
  it('runs gain, EQ, compressor, final gain, then the limiter', () => {
    const steps = studioFinalFilter(4.5, -2.1).split(',');
    expect(steps[0]).toBe('volume=4.5dB');
    expect(steps.slice(1, 1 + STUDIO_STEPS.length)).toEqual(STUDIO_STEPS);
    expect(steps.at(-2)).toBe('volume=-2.1dB');
    expect(steps.at(-1)).toBe(LIMITER);
  });

  it('measures the same chain, ending with the loudness meter', () => {
    const steps = studioMeasureFilter(4.5).split(',');
    expect(steps.slice(0, -1)).toEqual(['volume=4.5dB', ...STUDIO_STEPS]);
    expect(steps.at(-1)).toBe('ebur128=framelog=quiet');
  });

  it('cuts rumble first and has one gentle compressor', () => {
    expect(STUDIO_STEPS[0]).toBe('highpass=f=80');
    const comps = STUDIO_STEPS.filter((s) => s.startsWith('acompressor'));
    expect(comps).toHaveLength(1);
    expect(comps[0]).toContain('ratio=2:');
  });
});
