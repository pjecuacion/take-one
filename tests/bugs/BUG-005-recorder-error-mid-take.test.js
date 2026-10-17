/*
 * Purpose: BUG-005. If the recorder breaks or stops by itself mid-take, the app must find out
 *   at once (so it stops and saves), instead of showing a running timer while nothing is written.
 * Expected: an error after start, or a stop we didn't ask for, calls onRecorderError; our own
 *   Stop does not.
 * Related bug/lesson: BUG-005.
 * Preconditions: fake MediaRecorder / MediaStream (tests/bugs/fake-recorder.js).
 */
import { beforeEach, expect, it, vi } from 'vitest';
import { createRecorder } from '../../src/renderer/media/recorder.js';
import { FakeRecorder, fakeApi, installFakes } from './fake-recorder.js';

const TYPE = { mimeType: 'video/webm;codecs=h264,opus', ext: 'webm' };
const make = (onRecorderError) => createRecorder({ videoTrack: {}, audioTrack: {}, type: TYPE, api: fakeApi(), folder: 'C:/v', onRecorderError });

beforeEach(() => installFakes());

it('an error after start is reported', async () => {
  const onRecorderError = vi.fn();
  await make(onRecorderError).start();
  FakeRecorder.last.onerror({ error: new Error('GPU reset') });
  expect(onRecorderError).toHaveBeenCalledTimes(1);
});
it('a stop we did not ask for is reported', async () => {
  const onRecorderError = vi.fn();
  await make(onRecorderError).start();
  FakeRecorder.last.stop();
  await Promise.resolve();
  expect(onRecorderError).toHaveBeenCalledTimes(1);
});
it('our own Stop is not an error', async () => {
  const onRecorderError = vi.fn();
  const recorder = make(onRecorderError);
  await recorder.start();
  expect(await recorder.stop()).toEqual({ ok: true, file: 'C:/v/take.mp4' });
  expect(onRecorderError).not.toHaveBeenCalled();
});
