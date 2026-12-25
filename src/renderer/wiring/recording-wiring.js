// Connects the record bar, the F9 / Esc keys and the save-folder picker to the controller.
import { warmUpEncoder } from '../media/encoder-warmup.js';
import { pickRecordingType } from '../media/formats.js';
import { createRecordingController } from '../recording/controller.js';
import { mountRecordBar } from '../ui/record-bar.js';
import { showMessage } from '../ui/messages.js';

/** Keeps the encoder ready for the chosen video size. Returns whether it's ready right now. */
function keepEncoderWarm({ state, track, type }) {
  if (!type) return () => true;
  let size = state.get().videoSize;
  let current = warmUpEncoder(track, type, size);
  state.subscribe(({ videoSize }) => {
    if (videoSize === size) return; // it's locked during a take, so this never runs then
    size = videoSize;
    current.stop();
    current = warmUpEncoder(track, type, size);
  });
  return () => current.warm();
}

/** session: camera/mic/screen/audio tracks (see the controller); chooseScreen opens the picker. */
export function wireRecording({ state, session, compositor, onLock, chooseScreen, switchSounds }) {
  const recordingType = pickRecordingType((t) => MediaRecorder.isTypeSupported(t));
  const chooseFolder = async () => {
    const folder = await window.takeOne.files.chooseFolder();
    if (folder) state.update((s) => ({ ...s, outputFolder: folder }));
  };

  let controller = null;
  const prompter = window.takeOne.prompter;
  const bar = mountRecordBar({ state, onPress: () => controller.press(), onChooseFolder: chooseFolder });
  controller = createRecordingController({
    state, session, compositor, recordingType, bar, onLock, chooseFolder, chooseScreen, switchSounds,
    onTake: (event) => prompter.recording(event), // the teleprompter scrolls while recording
  });
  bar.render('idle');
  const encoderWarm = keepEncoderWarm({ state, track: compositor.outputTrack, type: recordingType });
  document.querySelector('#prompter-btn').addEventListener('click', () => prompter.toggle());
  window.takeOne.app.onPressRecord(() => controller.press()); // F9 pressed in the teleprompter

  if (!recordingType) {
    document.querySelector('#record-btn').disabled = true;
    showMessage({ title: "This PC can't record video here", detail: 'No supported video format was found.', tone: 'error' });
  }

  // Capture phase, so F9 works even while typing in an overlay's text box.
  window.addEventListener('keydown', (event) => {
    if (event.key === 'F9') {
      event.preventDefault();
      if (!event.repeat) controller.press(); // holding F9 must not start and stop takes
    } else if (event.key === 'F8') {
      event.preventDefault();
      if (!event.repeat) prompter.toggle();
    } else if (event.key === 'Escape' && controller.phase() === 'countdown') {
      event.preventDefault();
      event.stopImmediatePropagation();
      controller.cancel();
    }
  }, true);

  return { ...controller, encoderWarm };
}
