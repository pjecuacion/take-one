// The messages shown around a take: saved, couldn't save, folder problems, low space.
import { showMessage } from '../ui/messages.js';

const files = () => window.takeOne.files;
const fileName = (file) => file.split(/[\\/]/).pop();

const CLEAN_UP_NOTES = { failed: 'Saved without voice clean-up: the sound is as recorded.' }; // R58
const NO_WHOOSH = "The whooshes couldn't be added."; // R121

/**
 * voiceCleanUp: what happened to the voice clean-up ('done', 'skipped', 'failed' or none).
 * whoosh: 'failed' when the video was saved without them.
 */
export function showSaved(file, warning, { voiceCleanUp, whoosh } = {}) {
  const note = [CLEAN_UP_NOTES[voiceCleanUp], whoosh === 'failed' && NO_WHOOSH].filter(Boolean).join(' ');
  showMessage({
    title: warning || 'Saved',
    detail: [warning ? `Saved as ${fileName(file)}.` : fileName(file), note].filter(Boolean).join(' '),
    tone: warning || note ? 'warn' : 'ok',
    timeoutMs: warning ? 0 : 15_000,
    key: 'take',
    actions: [
      { label: 'Show in folder', onClick: () => files().show(file), keepOpen: true },
      { label: 'Play', onClick: () => files().play(file), keepOpen: true },
    ],
  });
}

export function showSaveFailed({ reason, rawPath }) {
  showMessage({
    title: "We couldn't finish the video",
    detail: `${reason} The raw recording is kept${rawPath ? `: ${rawPath}` : '.'}`,
    tone: 'error',
    key: 'take',
    actions: rawPath ? [{ label: 'Show in folder', onClick: () => files().show(rawPath), keepOpen: true }] : [],
  });
}

export function showStartFailed(reason) {
  showMessage({ title: "Recording couldn't start", detail: reason, tone: 'error', key: 'take' });
}

export function showFolderProblem(onChoose) {
  showMessage({
    title: "Can't save to this folder",
    detail: 'It may have been deleted, or its drive was unplugged. Pick another folder.',
    tone: 'error',
    key: 'folder',
    actions: [{ label: 'Choose folder', onClick: onChoose }],
  });
}

export function askLowSpace(onRecordAnyway, neededGb) {
  showMessage({
    title: `Less than ${neededGb} GB free on this drive`,
    detail: 'A long take might not fit.',
    tone: 'warn',
    key: 'folder',
    actions: [{ label: 'Record anyway', onClick: onRecordAnyway }, { label: 'Cancel' }],
  });
}

export function showNoCamera() {
  showMessage({ title: 'No camera picture', detail: 'Pick a camera before recording.', tone: 'error', key: 'take', timeoutMs: 8_000 });
}

export function showNoScreen(onChoose) {
  showMessage({
    title: 'Choose what to record first',
    detail: 'Pick a whole screen or one window.',
    tone: 'error',
    key: 'screen', // closed as soon as a screen opens (BUG-024)
    actions: [{ label: 'Choose…', onClick: onChoose }],
  });
}

export function showCameraLost() {
  showMessage({
    title: 'Your camera was unplugged',
    detail: 'The screen is still recording, without your bubble.',
    tone: 'warn',
    key: 'camera-lost',
  });
}

export function showNoMic() {
  showMessage({ title: 'No microphone', detail: 'This take will have no sound.', tone: 'warn', key: 'nomic', timeoutMs: 8_000 });
}
