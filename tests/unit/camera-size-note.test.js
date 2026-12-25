/*
 * Purpose: the line under the 4K switch says what the camera really sends (R134).
 * Expected: nothing when the switch or the camera is off; the size when it's 4K; where to look when it isn't.
 * Related bug/lesson: none.
 * Preconditions: none (pure function).
 */
import { expect, it } from 'vitest';
import { cameraSizeNote } from '../../src/renderer/ui/camera-size-note.js';

it('says nothing with the switch off or no camera', () => {
  expect(cameraSizeNote(false, { width: 3840, height: 2160 })).toBe('');
  expect(cameraSizeNote(true, null)).toBe('');
  expect(cameraSizeNote(true, {})).toBe('');
});
it('confirms 4K, and that the video stays 1080p', () => {
  expect(cameraSizeNote(true, { width: 3840, height: 2160 })).toBe('Getting 3840 × 2160 from the camera. The video stays 1080p.');
});
it('says so when the camera sends less', () => {
  expect(cameraSizeNote(true, { width: 1920, height: 1080 })).toContain('sends 1920 × 1080, not 4K');
});
