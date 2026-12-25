// Runs the record flow: checks, countdown, recorder, locks, timer and messages.
import { createRecorder } from '../media/recorder.js';
import { startCountdown } from './countdown.js';
import { preflight, sourceReady } from './preflight.js';
import { formatElapsed, initialRecordState, recordReducer } from './record-state.js';
import * as say from './take-messages.js';
import { watchTracks } from './track-watch.js';

const COUNTDOWN_SEC = 3;
const DISK_PROBLEM = "Your disk is full or can't be written. We kept what was recorded.";
const RECORDER_PROBLEM = 'Recording stopped unexpectedly. We saved what was recorded.';

/**
 * session: cameraTrack(), micTrack(), and in screen recording screenTrack(), screenReady() (waits
 * for a screen still opening) and audioTrack() (the mic mixed with computer sound).
 * onTake('start' | 'stop') is told when recording really starts and when it stops.
 * chooseScreen() opens the screen picker.
 */
export function createRecordingController({
  state, session, compositor, recordingType, bar, onLock, chooseFolder, onTake = () => {}, chooseScreen = () => {}, switchSounds,
}) {
  const api = window.takeOne.recording;
  const checks = { state, session, api, chooseFolder, chooseScreen };
  let rs = initialRecordState;
  let cancelCountdown = null;
  let recorder = null;
  let starting = null;
  let timer = null;
  let stopWatching = () => {};
  let lastResult = null;
  let checking = false;
  const idleWaiters = [];

  function dispatch(event) {
    const { state: next, effect } = recordReducer(rs, event);
    if (next === rs) return;
    rs = next;
    bar.render(rs.phase);
    onLock(rs.phase !== 'idle');
    if (rs.phase === 'idle') idleWaiters.splice(0).forEach((resolve) => resolve());
    if (effect) EFFECTS[effect]();
  }

  const EFFECTS = {
    'start-countdown': () => {
      cancelCountdown = startCountdown(COUNTDOWN_SEC, bar.showCountdown, () => {
        bar.showCountdown(null);
        dispatch({ type: 'countdown-done' });
      });
    },
    'cancel-countdown': () => {
      cancelCountdown?.();
      bar.showCountdown(null);
    },
    'start-recording': () => { starting = startRecording(); },
    'stop-recording': () => { stopRecording(); },
  };

  async function startRecording() {
    lastResult = null;
    if (!sourceReady(checks)) {
      dispatch({ type: 'start-failed' }); // it went away during the countdown (BUG-026)
      return;
    }
    try {
      recorder = createRecorder({
        videoTrack: compositor.outputTrack,
        audioTrack: session.audioTrack?.() ?? session.micTrack(),
        voice: session.voiceMode?.() ?? 'off',
        switchSounds,
        type: recordingType,
        videoSize: state.get().videoSize,
        api,
        folder: state.get().outputFolder,
        onWriteError: () => dispatch({ type: 'failed', message: DISK_PROBLEM }),
        onRecorderError: () => dispatch({ type: 'failed', message: RECORDER_PROBLEM }),
      });
      stopWatching = watchTracks(checks, {
        onStop: (message) => dispatch({ type: 'failed', message }),
        onBubbleLost: () => say.showCameraLost(),
      });
      await recorder.start();
      onTake('start');
      const live = recorder;
      timer = setInterval(() => bar.setElapsed(formatElapsed(live.elapsedMs())), 250);
    } catch (err) {
      stopWatching();
      recorder = null;
      say.showStartFailed(err.message);
      dispatch({ type: 'start-failed', message: err.message });
    }
  }

  async function stopRecording() {
    stopWatching();
    await starting; // Stop can arrive while the recorder is still starting
    onTake('stop'); // after the start, so 'start' can't arrive after 'stop' (BUG-017)
    clearInterval(timer); // only now does the timer exist
    timer = null;
    if (!recorder) return; // it never started; start-failed already went back to idle
    const result = await recorder.stop().catch((err) => ({ ok: false, reason: err.message }));
    recorder = null;
    lastResult = result;
    bar.setElapsed('00:00');
    if (result.ok) {
      say.showSaved(result.file, rs.error, result);
      dispatch({ type: 'saved' });
    } else {
      say.showSaveFailed(result);
      dispatch({ type: 'save-failed', message: result.reason });
    }
  }

  /** options.lowSpaceOk: "Record anyway" was pressed on the low-space question. */
  async function press(options) {
    if (rs.phase !== 'idle') return dispatch({ type: 'press' });
    if (checking) return undefined;
    checking = true;
    try {
      const lowSpaceOk = options?.lowSpaceOk === true;
      const recordAnyway = () => press({ lowSpaceOk: true });
      if (await preflight(checks, { lowSpaceOk, recordAnyway })) {
        dispatch({ type: 'press', countdownOn: state.get().countdown });
      }
    } finally {
      checking = false;
    }
    return undefined;
  }

  return {
    press,
    cancel: () => dispatch({ type: 'cancel' }),
    phase: () => rs.phase,
    lastResult: () => lastResult,
    /** For closing the app: stop any take and wait until it's saved. */
    async stopAndWait() {
      if (rs.phase === 'countdown') dispatch({ type: 'cancel' });
      if (rs.phase === 'idle') return;
      const idle = new Promise((resolve) => idleWaiters.push(resolve));
      if (rs.phase === 'recording') dispatch({ type: 'press' });
      await idle;
    },
  };
}
