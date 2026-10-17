/*
 * Purpose: BUG-017. When Stop arrives while the recorder is still starting, the teleprompter must
 *   end up stopped.
 * Expected: the take events end with 'stop' (start, then stop), never stop-then-start.
 * Related bug/lesson: BUG-017 (stop was sent before the start had finished).
 * Preconditions: fake timers, fake MediaRecorder, mocked take messages.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fakeApi, installFakes } from './fake-recorder.js';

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

it('the teleprompter is told stop after start', async () => {
  const events = [];
  const controller = createRecordingController({
    state: { get: () => ({ countdown: false, outputFolder: 'C:/v' }) },
    session: { cameraTrack: () => track, micTrack: () => track },
    compositor: { outputTrack: {} },
    recordingType: { mimeType: 'video/webm', ext: 'webm' },
    bar: { render() {}, setElapsed() {}, showCountdown() {} },
    onLock() {},
    chooseFolder() {},
    onTake: (event) => events.push(event),
  });
  await controller.press();
  controller.press(); // Stop while the recorder is still starting
  releaseBegin();
  await vi.waitFor(() => expect(controller.phase()).toBe('idle'));
  expect(events).toEqual(['start', 'stop']);
});
