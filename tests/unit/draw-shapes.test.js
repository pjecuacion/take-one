/*
 * Purpose: shape maths for arrows, stars and the laser frame animation.
 * Expected: arrow head corners from the plan; a star has 10 corners inside its box with the top
 *   point centred; the laser animation loops every 4 s at speed 1 and twice as fast at speed 2.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import { arrowHead, starPoints } from '../../src/renderer/scene/draw-shapes.js';
import { laserPhase } from '../../src/renderer/scene/draw-laser.js';

it('arrow head', () => expect(arrowHead(0, 0, 100, 0, 10)).toEqual([[100, 0], [60, 20], [60, -20]]));
it('star corners', () => {
  const pts = starPoints({ x: 0, y: 0, w: 200, h: 200 });
  expect(pts).toHaveLength(10);
  expect(pts[0][0]).toBeCloseTo(100);
  expect(pts[0][1]).toBeCloseTo(0);
  pts.forEach(([x, y]) => {
    expect(x).toBeGreaterThanOrEqual(-1e-9);
    expect(x).toBeLessThanOrEqual(200 + 1e-9);
    expect(y).toBeLessThanOrEqual(200 + 1e-9);
  });
});
it('laser animation loops every 4 s', () => {
  expect(laserPhase(0)).toBe(0);
  expect(laserPhase(1000)).toBeCloseTo(0.25);
  expect(laserPhase(4000)).toBeCloseTo(0);
  expect(laserPhase(1000, 2)).toBeCloseTo(0.5);
  expect(laserPhase(-1000)).toBeCloseTo(0.75);
});
