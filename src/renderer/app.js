// Entry point: loads settings, then wires the preview, devices and recording together.
import { createState } from './state.js';
import { createCompositor } from './media/compositor.js';
import { sceneFromSettings } from './scene/draw-scene.js';
import { createOverlayDrawer } from './scene/draw-overlay.js';
import { createImageCache } from './scene/image-cache.js';
import { mountPicturePanel } from './ui/picture-panel.js';
import { wireMedia } from './wiring/media-wiring.js';
import { wireRecording } from './wiring/recording-wiring.js';
import { offerRecovery } from './recording/recovery-prompt.js';
import { wireOverlays } from './wiring/overlay-wiring.js';

const $ = (selector) => document.querySelector(selector);
const api = window.takeOne;

async function boot() {
  const info = await api.getInfo();
  $('#app-version').textContent = info.version;
  const state = createState(await api.settings.load(), (s) => api.settings.save(s));

  const picturePanel = mountPicturePanel(state);
  let overlays = null;
  const images = createImageCache(() => overlays?.render());
  const getScene = () => sceneFromSettings(state.get());
  const compositor = createCompositor($('#output'), getScene, createOverlayDrawer(images));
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

  api.app.onClosing(async () => {
    await controller.stopAndWait();
    await state.flush();
    api.app.readyToQuit();
  });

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
    };
  }
  window.__takeOneReady = true;
}

boot();
