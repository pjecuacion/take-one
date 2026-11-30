// Connects auto-frame (the picture follows your face) to the compositor and the picture panel.
// Returns the face finder too, which the camera look shares.
import { createAutoFramer } from '../media/auto-framer.js';
import { createFaceTracker } from '../media/face-tracker.js';
import { showMessage } from '../ui/messages.js';

export function wireAutoFrame({ state, compositor, picturePanel }) {
  const tracker = createFaceTracker({
    onUnavailable: (err) => {
      picturePanel.setAutoFrameAvailable(false, "Auto-frame isn't available on this PC.");
      state.update((s) => ({ ...s, autoFrame: false }));
      showMessage({ title: "Auto-frame couldn't start", detail: err?.message || String(err), tone: 'warn', timeoutMs: 12_000 });
    },
  });
  const framer = createAutoFramer(tracker);
  compositor.onCameraFrame((frame) => framer.onFrame(frame, state.get()));

  let wasOn = state.get().autoFrame;
  state.subscribe((s) => {
    if (wasOn && !s.autoFrame) tracker.reset(); // start fresh next time
    wasOn = s.autoFrame;
  });

  const status = document.querySelector('#autoframe-status');
  setInterval(() => {
    status.hidden = !state.get().autoFrame;
    status.textContent = framer.following() ? 'Following your face' : 'Looking for a face…';
  }, 500);
  return { framer, tracker };
}
