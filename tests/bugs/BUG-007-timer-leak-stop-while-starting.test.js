/*
 * Purpose: BUG-007. Pressing Stop while the recorder is still starting must not leave the timer
 *   running for the rest of the session.
 * Expected: after Record, Stop (before the start finishes) and the save, no timers are left.
 * Related bug/lesson: BUG-007 (the timer was cleared before it existed, then created).
 * Preconditions: fake timers, fake MediaRecorder, mocked take messages.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { FakeRecorder, fakeApi, installFakes } from './fake-recorder.js';

vi.mock('../../src/renderer/recording/take-messages.js', () => ({
  showSaved: vi.fn(), showSaveFailed: vi.fn(), showStartFailed: vi.fn(), showFolderProblem: vi.fn(),
  askLowSpace: vi.fn(), showNoCamera: vi.fn(), showNoMic: vi.fn(),
}));
const { createRecordingController } = await import('../../src/renderer/recording/controller.js');

const track = { addEventListener() {}, removeEventListener() {} };
let releaseBegin;

beforeEach(() => {
  vi.useFakeTimers();
  installFakes();
  globalThis.window = {
    takeOne: { recording: fakeApi({ begin: () => new Promise((resolve) => { releaseBegin = () => resolve({ id: 'r1' }); }) }) },
  };
});
afterEach(() => vi.useRealTimers());

it('Stop while the recorder is still starting leaves no running timer', async () => {
  const controller = createRecordingController({
    state: { get: () => ({ countdown: false, outputFolder: 'C:/v' }) },
    session: { cameraTrack: () => track, micTrack: () => track },
    compositor: { outputTrack: {} },
    recordingType: { mimeType: 'video/webm', ext: 'webm' },
    bar: { render() {}, setElapsed() {}, showCountdown() {} },
    onLock() {},
    chooseFolder() {},
  });
  await controller.press();
  expect(controller.phase()).toBe('recording');
  controller.press(); // Stop, while api.begin hasn't answered yet
  releaseBegin();
  await vi.waitFor(() => expect(controller.phase()).toBe('idle'));
  expect(FakeRecorder.last.state).toBe('inactive');
  expect(vi.getTimerCount()).toBe(0);
});
