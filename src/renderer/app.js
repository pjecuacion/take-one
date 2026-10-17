// Entry point: loads settings, then wires the preview, overlays, devices and recording together.
import { createState } from './state.js';
import { closeSafely } from './app-closing.js';
import { createCompositor } from './media/compositor.js';
import { sceneFromSettings } from './scene/draw-scene.js';
import { createOverlayDrawer } from './scene/draw-overlay.js';
import { createImageCache } from './scene/image-cache.js';
import { mountPicturePanel } from './ui/picture-panel.js';
import { showMessage } from './ui/messages.js';
import { offerRecovery } from './recording/recovery-prompt.js';
import { wireAutoFrame } from './wiring/autoframe-wiring.js';
import { wireMedia } from './wiring/media-wiring.js';
import { wireOverlays } from './wiring/overlay-wiring.js';
import { wireRecording } from './wiring/recording-wiring.js';

const $ = (selector) => document.querySelector(selector);
const api = window.takeOne;

async function boot() {
  const info = await api.getInfo();
  $('#app-version').textContent = info.version;
  const state = createState(await api.settings.load(), (s) => api.settings.save(s));

  let overlays = null;
  let framer = null;
  const picturePanel = mountPicturePanel(state);
  const images = createImageCache(() => overlays?.render());
  const getScene = () => {
    const s = state.get();
    return sceneFromSettings(s, framer ? framer.framing(s) : s.framing);
  };
  const compositor = createCompositor($('#output'), getScene, createOverlayDrawer(images), {
    onFrameError: (err) => showMessage({
      title: "The picture can't be recorded right now",
      detail: `${err.message} Try removing the last overlay you added.`,
      tone: 'error',
    }),
  });
  framer = wireAutoFrame({ state, compositor, picturePanel });
  overlays = wireOverlays({ state, images, getScene });
  const media = wireMedia({ state, compositor });
  const controller = wireRecording({
    state,
    session: media.session,
    compositor,
    onLock: (locked) => {
      media.setLocked(locked);
      picturePanel.setLocked(locked);
    },
  });

  api.app.onClosing(() => closeSafely([() => controller.stopAndWait(), () => state.flush()], api.app.readyToQuit));

  compositor.start(null);
  await media.start();
  offerRecovery(state.get().outputFolder);

  if (info.test) {
    window.__takeOneTest = {
      getState: state.get,
      getSelectedId: overlays.actions.selectedId,
      cameraTrack: () => media.session.cameraTrack(),
      micTrack: () => media.session.micTrack(),
      frameCount: compositor.frameCount,
      phase: controller.phase,
      lastResult: controller.lastResult,
      autoFrame: () => ({ following: framer.following(), framing: framer.framing(state.get()) }),
    };
  }
  window.__takeOneReady = true;
}

boot();
