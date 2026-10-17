// Runs the record flow: checks, countdown, recorder, locks, timer and messages.
import { createRecorder } from '../media/recorder.js';
import { startCountdown } from './countdown.js';
import { formatElapsed, initialRecordState, recordReducer } from './record-state.js';
import * as say from './take-messages.js';

const COUNTDOWN_SEC = 3;
const UNPLUGGED = {
  camera: 'Your camera was unplugged. We saved what was recorded.',
  mic: 'Your microphone was unplugged. We saved what was recorded.',
  screen: 'The screen or window you were recording went away. We saved what was recorded.',
};
const DISK_PROBLEM = "Your disk is full or can't be written. We kept what was recorded.";
const RECORDER_PROBLEM = 'Recording stopped unexpectedly. We saved what was recorded.';

/**
 * session: cameraTrack(), micTrack(), and in screen recording screenTrack() and audioTrack()
 * (the mic mixed with computer sound). onTake('start' | 'stop') is told when recording really
 * starts and when it stops. chooseScreen() opens the screen picker.
 */
export function createRecordingController({
  state, session, compositor, recordingType, bar, onLock, chooseFolder, onTake = () => {}, chooseScreen = () => {},
}) {
  const api = window.takeOne.recording;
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

  function watchTracks() {
    const offs = [['camera', session.cameraTrack()], ['mic', session.micTrack()], ['screen', session.screenTrack?.()]]
      .filter(([, track]) => track)
      .map(([kind, track]) => {
        const onEnded = () => dispatch({ type: 'failed', message: UNPLUGGED[kind] });
        track.addEventListener('ended', onEnded);
        return () => track.removeEventListener('ended', onEnded);
      });
    stopWatching = () => offs.forEach((off) => off());
  }

  async function startRecording() {
    lastResult = null;
    try {
      recorder = createRecorder({
        videoTrack: compositor.outputTrack,
        audioTrack: session.audioTrack?.() ?? session.micTrack(),
        type: recordingType,
        api,
        folder: state.get().outputFolder,
        onWriteError: () => dispatch({ type: 'failed', message: DISK_PROBLEM }),
        onRecorderError: () => dispatch({ type: 'failed', message: RECORDER_PROBLEM }),
      });
      watchTracks();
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
      say.showSaved(result.file, rs.error);
      dispatch({ type: 'saved' });
    } else {
      say.showSaveFailed(result);
      dispatch({ type: 'save-failed', message: result.reason });
    }
  }

  const begin = () => dispatch({ type: 'press', countdownOn: state.get().countdown });

  async function preflight() {
    const screenMode = (state.get().source ?? 'camera') !== 'camera';
    if (screenMode && !session.screenTrack?.()) return say.showNoScreen(chooseScreen), false;
    if (!screenMode && !session.cameraTrack()) return say.showNoCamera(), false;
    const check = await api.checkFolder(state.get().outputFolder);
    if (!check.ok) return say.showFolderProblem(chooseFolder), false;
    if (!session.micTrack()) say.showNoMic();
    if (check.lowSpace) return say.askLowSpace(begin), false;
    return true;
  }

  async function press() {
    if (rs.phase !== 'idle') return dispatch({ type: 'press' });
    if (checking) return undefined;
    checking = true;
    try {
      if (await preflight()) begin();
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
