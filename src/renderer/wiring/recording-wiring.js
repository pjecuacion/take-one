// Connects the record bar, the F9 / Esc keys and the save-folder picker to the controller.
import { pickRecordingType } from '../media/formats.js';
import { createRecordingController } from '../recording/controller.js';
import { mountRecordBar } from '../ui/record-bar.js';
import { showMessage } from '../ui/messages.js';

export function wireRecording({ state, session, compositor, onLock }) {
  const recordingType = pickRecordingType((t) => MediaRecorder.isTypeSupported(t));
  const chooseFolder = async () => {
    const folder = await window.takeOne.files.chooseFolder();
    if (folder) state.update((s) => ({ ...s, outputFolder: folder }));
  };

  let controller = null;
  const bar = mountRecordBar({ state, onPress: () => controller.press(), onChooseFolder: chooseFolder });
  controller = createRecordingController({ state, session, compositor, recordingType, bar, onLock, chooseFolder });
  bar.render('idle');

  if (!recordingType) {
    document.querySelector('#record-btn').disabled = true;
    showMessage({ title: "This PC can't record video here", detail: 'No supported video format was found.', tone: 'error' });
  }

  // Capture phase, so F9 works even while typing in an overlay's text box.
  window.addEventListener('keydown', (event) => {
    if (event.key === 'F9') {
      event.preventDefault();
      if (!event.repeat) controller.press(); // holding F9 must not start and stop takes
    } else if (event.key === 'Escape' && controller.phase() === 'countdown') {
      event.preventDefault();
      event.stopImmediatePropagation();
      controller.cancel();
    }
  }, true);

  return controller;
}
