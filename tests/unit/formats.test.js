/*
 * Purpose: choosing the MediaRecorder type.
 * Expected: the three spec types in order; the first supported one wins; null when none work.
 * Related bug/lesson: LESSON-001.
 * Preconditions: none (pure functions).
 */
import { expect, it } from 'vitest';
import {
  frameApiSupport, KEYFRAME_INTERVAL_MS, pickRecordingType, RECORDING_TYPES,
} from '../../src/renderer/media/formats.js';

it('lists the three spec types in order (LESSON-003)', () => {
  expect(RECORDING_TYPES.map((t) => t.mimeType)).toEqual([
    'video/webm;codecs=h264,opus',
    'video/mp4;codecs=avc1.640028,mp4a.40.2',
    'video/webm;codecs=vp9,opus',
  ]);
});
it('asks for a keyframe every second', () => expect(KEYFRAME_INTERVAL_MS).toBe(1000));
it('picks the first supported type', () => expect(pickRecordingType(() => true)).toEqual(RECORDING_TYPES[0]));
it('skips unsupported types', () => expect(pickRecordingType((m) => m.startsWith('video/webm')).ext).toBe('webm'));
it('returns null when nothing works', () => expect(pickRecordingType(() => false)).toBeNull());
it('reports missing frame APIs', () => expect(frameApiSupport({})).toEqual({ processor: false, generator: false }));
