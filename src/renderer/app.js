// Entry point: loads settings, then wires the preview, sources, overlays, devices and recording.
import { createState } from './state.js';
import { closeSafely } from './app-closing.js';
import { createAudioMix } from './media/audio-mix.js';
import { createCompositor } from './media/compositor.js';
import { bubbleItem } from './scene/bubble.js';
import { OUTPUT_SIZES } from './scene/camera-fit.js';
import { createCameraPainter } from './scene/camera-painter.js';
import { sceneFromSettings } from './scene/draw-scene.js';
import { createOverlayDrawer } from './scene/draw-overlay.js';
import { createImageCache } from './scene/image-cache.js';
import { mountPicturePanel } from './ui/picture-panel.js';
import { showMessage } from './ui/messages.js';
import { offerRecovery } from './recording/recovery-prompt.js';
import { wireAutoFrame } from './wiring/autoframe-wiring.js';
import { wireLook } from './wiring/look-wiring.js';
import { wireMedia } from './wiring/media-wiring.js';
import { wireOverlays } from './wiring/overlay-wiring.js';
import { wireRecording } from './wiring/recording-wiring.js';
import { wireSource } from './wiring/source-wiring.js';

const $ = (selector) => document.querySelector(selector);
const api = window.takeOne;

function frameErrorMessage(err) {
  showMessage({
    title: "The picture can't be recorded right now",
    detail: `${err.message} Try removing the last overlay or picture you added.`,
    tone: 'error',
  });
}

/** Everything the record controller needs to know about the live tracks. */
function liveTracks({ state, media, source }) {
  const mix = createAudioMix();
  return {
    cameraTrack: () => media.session.cameraTrack(),
    micTrack: () => media.session.micTrack(),
    screenTrack: () => (state.get().source === 'camera' ? null : source.screen.videoTrack()),
    audioTrack() {
      const s = state.get();
      const pcSound = s.source !== 'camera' && s.screen.sound ? source.screen.audioTrack() : null;
      return pcSound ? mix.set([media.session.micTrack(), pcSound]) : media.session.micTrack();
    },
  };
}

async function boot() {
  const info = await api.getInfo();
  $('#app-version').textContent = info.version;
  const state = createState(await api.settings.load(), (s) => api.settings.save(s));

  let overlays = null;
  let framer = null;
  let look = null;
  let controller = null;
  const picturePanel = mountPicturePanel(state);
  const images = createImageCache(() => overlays?.render());
  const getScene = () => {
    const s = state.get();
    return sceneFromSettings(s, framer ? framer.framing(s) : s.framing);
  };
  const painters = {
    camera: createCameraPainter({ images, getMask: () => look?.segmenter.mask() ?? null }),
    overlay: createOverlayDrawer(images),
  };
  const compositor = createCompositor($('#output'), getScene, painters, { onFrameError: frameErrorMessage });
  framer = wireAutoFrame({ state, compositor, picturePanel });
  look = wireLook({ state, compositor });
  overlays = wireOverlays({ state, images, getScene });
  const media = wireMedia({ state, compositor });
  const source = wireSource({
    state, compositor, session: media.session, isRecording: () => controller?.phase() !== 'idle',
  });
  controller = wireRecording({
    state,
    session: liveTracks({ state, media, source }),
    compositor,
    chooseScreen: source.chooseScreen,
    onLock: (locked) => {
      media.setLocked(locked);
      picturePanel.setLocked(locked);
      source.setLocked(locked);
    },
  });

  api.app.onClosing(() => closeSafely([() => controller.stopAndWait(), () => state.flush()], api.app.readyToQuit));

  await media.start();
  await source.start();
  offerRecovery(state.get().outputFolder);

  if (info.test) {
    window.__takeOneTest = {
      getState: state.get,
      getSelectedId: overlays.actions.selectedId,
      cameraTrack: () => media.session.cameraTrack(),
      micTrack: () => media.session.micTrack(),
      screenTrack: () => source.screen.videoTrack(),
      cameraOn: () => Boolean(media.session.cameraTrack()),
      frameCount: compositor.frameCount,
      phase: controller.phase,
      lastResult: controller.lastResult,
      autoFrame: () => ({ following: framer.following(), framing: framer.framing(state.get()) }),
      segmenterReady: () => look.segmenter.ready(),
      bubble: () => bubbleItem(state.get(), OUTPUT_SIZES[state.get().format]),
    };
  }
  window.__takeOneReady = true;
}

boot();
