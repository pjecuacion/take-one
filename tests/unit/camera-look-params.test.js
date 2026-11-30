/*
 * Purpose: camera look settings turn into the right numbers for the graphics card (R77, R78).
 * Expected: soft skin gets stronger level by level; the blur scales with picture height; the face
 *   area is around the face (a bit lower, taller than wide); face light is 0 without a face; the
 *   face area glides towards a new face instead of jumping; the filter mix is 0 for "None".
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { blurRadius, easeFace, faceEllipse, lookUniforms, MAX_FACE_LIFT, SOFT_SKIN } from '../../src/shared/camera-look-params.js';
import { defaultCameraLook } from '../../src/shared/settings-camera-look.js';

const src = { w: 1920, h: 1080 };
const face = { cx: 0.5, cy: 0.4, size: 0.3 };

describe('camera look numbers', () => {
  it('soft skin levels get stronger', () => {
    const order = ['off', 'light', 'medium', 'strong'].map((l) => SOFT_SKIN[l]);
    for (let i = 1; i < order.length; i += 1) {
      expect(order[i].amount).toBeGreaterThan(order[i - 1].amount);
      expect(order[i].range).toBeGreaterThan(order[i - 1].range);
    }
  });

  it('the blur scales with the picture height', () => {
    expect(blurRadius('medium', 2160)).toBe(2 * blurRadius('medium', 1080));
    expect(blurRadius('off', 1080)).toBe(0);
  });

  it('the face area sits around the face, reaching a bit lower', () => {
    const e = faceEllipse(face, src);
    expect(e.x).toBe(960);
    expect(e.y).toBeGreaterThan(0.4 * 1080);
    expect(e.ry).toBeGreaterThan(e.rx);
    expect(faceEllipse(null, src)).toBeNull();
  });

  it('face light needs a face; the filter mix follows the strength', () => {
    const look = { ...defaultCameraLook(), faceLight: 1, filter: 'vivid', filterStrength: 0.4 };
    expect(lookUniforms(look, null, src).lift).toBe(0);
    expect(lookUniforms(look, face, src).lift).toBe(MAX_FACE_LIFT);
    expect(lookUniforms(look, face, src).lutMix).toBe(0.4);
    expect(lookUniforms({ ...look, filter: 'none' }, face, src).lutMix).toBe(0);
  });

  it('the face area glides towards a new face', () => {
    expect(easeFace(null, face)).toEqual(face);
    expect(easeFace(face, null)).toBe(face);
    const moved = easeFace(face, { cx: 0.7, cy: 0.4, size: 0.3 }, 0.25);
    expect(moved.cx).toBeCloseTo(0.55, 6);
  });
});
