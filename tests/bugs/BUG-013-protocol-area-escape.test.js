/*
 * Purpose: BUG-013. An app:// URL for one area must not reach another source folder.
 * Expected: "renderer/../main/…" (which is what "renderer/..%2fmain%2f…" decodes to) and
 *   "shared/../preload/…" resolve to nothing.
 * Related bug/lesson: BUG-013.
 * Preconditions: none (pure function).
 */
import { expect, it } from 'vitest';
import { resolveAppUrl } from '../../src/main/safe-path.js';

const roots = { srcDir: 'C:/app/src', imagesDir: 'C:/data/overlay-images' };

it('cannot climb from renderer into main', () => {
  expect(resolveAppUrl('take-one', decodeURIComponent('renderer/..%2fmain%2fmain.js'), roots)).toBeNull();
});
it('cannot climb from shared into preload', () => {
  expect(resolveAppUrl('take-one', 'shared/../preload/preload.cjs', roots)).toBeNull();
});
