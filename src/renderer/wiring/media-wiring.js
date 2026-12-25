// Connects the camera/mic session, the level meter and the compositor to the device panel.
import { createMediaSession } from '../media/media-session.js';
import { createMicMeter } from '../media/mic-meter.js';
import { mountDevicePanel } from '../ui/device-panel.js';

export function wireMedia({ state, compositor }) {
  let session = null;
  let meter = null;
  let liveCamera = null;
  let liveMic = null;

  const panel = mountDevicePanel({
    onPickCamera: (id) => session.pick('camera', id),
    onPickMic: (id) => session.pick('mic', id),
    on4k: (on) => session.setCamera4k(on),
    onNoise: (on) => session.setNoiseReduction(on),
    onVoice: (on) => state.update((s) => ({ ...s, voiceCleanUp: on })),
  });
  panel.set4k(state.get().camera4k);
  panel.setNoise(state.get().noiseReduction);
  panel.setVoice(state.get().voiceCleanUp);
  // The same clean-up for files you already have, in its own window (R66).
  document.querySelector('#cleanup-btn').addEventListener('click', () => window.takeOne.cleanUp.open());

  function onStreams() {
    const mic = session.micTrack();
    if (mic !== liveMic) {
      liveMic = mic;
      meter?.stop();
      meter = mic ? createMicMeter(new MediaStream([mic]), panel.setLevel) : null;
      if (!mic) panel.setLevel({ peakDb: -100, clipping: false });
    }
    const camera = session.cameraTrack();
    if (camera !== liveCamera) {
      liveCamera = camera;
      compositor.setCamera(camera);
    }
    panel.setCameraSize(camera?.getSettings() ?? null);
  }

  session = createMediaSession({
    state,
    onDevices: (lists, ids) => panel.setDevices(lists, ids),
    onStreams,
  });

  return {
    session,
    start: () => session.start(),
    /** The switch for the camera's 4K picture goes on, if it isn't yet. */
    use4kCamera() {
      if (state.get().camera4k) return;
      panel.set4k(true);
      session.setCamera4k(true);
    },
    setLocked(locked) {
      panel.setLocked(locked);
      session.setLocked(locked);
    },
  };
}
