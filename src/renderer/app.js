// Entry point: wires the UI, media and recording modules together.
import { createState } from './state.js';
import { createMediaSession } from './media/media-session.js';
import { createMicMeter } from './media/mic-meter.js';
import { createCompositor } from './media/compositor.js';
import { sceneFromSettings } from './scene/draw-scene.js';
import { mountDevicePanel } from './ui/device-panel.js';
import { mountPicturePanel } from './ui/picture-panel.js';

const $ = (selector) => document.querySelector(selector);
const api = window.takeOne;

function meterRestarter(panel) {
  let meter = null;
  return (micTrack) => {
    meter?.stop();
    meter = micTrack ? createMicMeter(new MediaStream([micTrack]), panel.setLevel) : null;
    if (!micTrack) panel.setLevel({ peakDb: -100, clipping: false });
  };
}

async function boot() {
  const info = await api.getInfo();
  $('#app-version').textContent = info.version;
  const state = createState(await api.settings.load(), (s) => api.settings.save(s));
  api.app.onClosing(async () => {
    await state.flush();
    api.app.readyToQuit();
  });

  const picturePanel = mountPicturePanel(state);
  const compositor = createCompositor($('#output'), () => sceneFromSettings(state.get()), () => {});

  let session = null;
  const devicePanel = mountDevicePanel({
    onPickCamera: (id) => session.pick('camera', id),
    onPickMic: (id) => session.pick('mic', id),
    onNoise: (on) => session.setNoiseReduction(on),
  });
  devicePanel.setNoise(state.get().noiseReduction);
  const restartMeter = meterRestarter(devicePanel);
  let liveCamera = null;
  session = createMediaSession({
    state,
    onDevices: (lists, ids) => devicePanel.setDevices(lists, ids),
    onStreams: () => {
      restartMeter(session.micTrack());
      if (session.cameraTrack() !== liveCamera) {
        liveCamera = session.cameraTrack();
        compositor.start(liveCamera);
      }
    },
  });
  compositor.start(null);
  await session.start();

  if (info.test) {
    window.__takeOneTest = {
      getState: state.get,
      cameraTrack: () => session.cameraTrack(),
      micTrack: () => session.micTrack(),
      frameCount: compositor.frameCount,
    };
  }
  window.__takeOneReady = true;
  return { state, session, compositor, picturePanel, devicePanel };
}

boot();
