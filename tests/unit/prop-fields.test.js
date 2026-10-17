/*
 * Purpose: switching a laser frame to Circle (R37).
 * Expected: Circle squares the frame up around its centre (a true circle); Rectangle only changes
 *   the shape.
 * Related bug/lesson: none.
 * Preconditions: none (pure function).
 */
import { expect, it } from 'vitest';
import { laserShapePatch } from '../../src/renderer/ui/prop-fields.js';

it('Circle squares the frame up around its centre', () => {
  expect(laserShapePatch('circle', { x: 24, y: 24, w: 1872, h: 1032 })).toEqual({ shape: 'circle', w: 1032, h: 1032, x: 444, y: 24 });
});
it('Rectangle only changes the shape', () => {
  expect(laserShapePatch('rect', { x: 1, y: 2, w: 3, h: 4 })).toEqual({ shape: 'rect' });
});
