/*
 * Purpose: BUG-012. When the recorder fails to start, the empty raw file must be closed and removed.
 * Expected: start() rejects, and api.abort is called with the take's id.
 * Related bug/lesson: BUG-012 (the file stayed open until quit and left a stray raw behind).
 * Preconditions: fake MediaRecorder that fails to start.
 */
import { beforeEach, expect, it, vi } from 'vitest';
import { createRecorder } from '../../src/renderer/media/recorder.js';
import { FakeRecorder, fakeApi, installFakes } from './fake-recorder.js';

beforeEach(() => installFakes());

it('a failed start aborts the raw file', async () => {
  FakeRecorder.failStart = true;
  const abort = vi.fn(async () => {});
  const recorder = createRecorder({
    videoTrack: {}, audioTrack: {}, type: { mimeType: 'video/webm', ext: 'webm' }, api: fakeApi({ abort }), folder: 'C:/v',
  });
  await expect(recorder.start()).rejects.toThrow('encoder failed to start');
  expect(abort).toHaveBeenCalledWith('r1');
});
