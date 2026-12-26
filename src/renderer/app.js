// Entry point: loads settings, then wires the preview, sources, overlays, devices and recording.
import { isScreenSource } from '../shared/settings-source.js';
import { voiceModeFor } from '../shared/voice-chain.js';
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
import { createLayoutPainter } from './scene/layout-painter.js';
import { createTicker } from './scene/ticker.js';
import { createTransitionClock } from './scene/transition-clock.js';
import { mountPicturePanel } from './ui/picture-panel.js';
import { showMessage } from './ui/messages.js';
import { offerRecovery } from './recording/recovery-prompt.js';
import { createSwitchSounds } from './recording/switch-sounds.js';
import { mountVideoSizePanel } from './ui/video-size-panel.js';
import { mountWhooshPanel } from './ui/whoosh-panel.js';
import { wireAutoFrame } from './wiring/autoframe-wiring.js';
import { wireCameraLook } from './wiring/camera-look-wiring.js';
import { wireKeys } from './wiring/keys-wiring.js';
import { wireLayout } from './wiring/layout-wiring.js';
import { wireLook } from './wiring/look-wiring.js';
import { wireMedia } from './wiring/media-wiring.js';
import { wireOverlays } from './wiring/overlay-wiring.js';
import { wireRecording } from './wiring/recording-wiring.js';
import { wireScenes } from './wiring/scenes-wiring.js';
import { wireSource } from './wiring/source-wiring.js';
import { wireTicker } from './wiring/ticker-wiring.js';
import { wireZoom } from './wiring/zoom-wiring.js';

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
  const computerTrack = () => {
    const s = state.get();
    return isScreenSource(s.source) && s.screen.sound ? source.screen.audioTrack() : null;
  };
  return {
    cameraTrack: () => media.session.cameraTrack(),
    micTrack: () => media.session.micTrack(),
    screenTrack: () => (isScreenSource(state.get().source) ? source.screen.videoTrack() : null),
    screenReady: () => source.settled(),
    audioTrack() {
      const computer = computerTrack();
      const mic = media.session.micTrack();
      return computer ? mix.set({ mic, computer }) : mic;
    },
    voiceMode: () => voiceModeFor({ cleanUp: state.get().voiceCleanUp, computerSound: Boolean(computerTrack()) }),
  };
}

async function boot() {
  const info = await api.getInfo();
  $('#app-version').textContent = info.version;
  document.title = `Take One ${info.version}`; // the title bar: always in sight, never in a video (R104)
  const state = createState(await api.settings.load(), (s) => api.settings.save(s));

  let overlays = null;
  let framer = null;
  let look = null;
  let cameraLook = null;
  let scenes = null;
  let inTake = false; // from the press of Record, so also in the countdown
  const keys = wireKeys({ state }); // first, see there
  const picturePanel = mountPicturePanel(state);
  const images = createImageCache(() => overlays?.render());
  const getScene = () => {
    const s = state.get();
    return { ...sceneFromSettings(s, framer ? framer.framing(s) : undefined), switches: scenes?.switches(), preview: !inTake };
  };
  const zoom = wireZoom({ state, keys });
  const switchSounds = createSwitchSounds(state);
  const painters = {
    zoom: zoom.view,
    camera: createCameraPainter({
      images,
      getMask: () => look?.segmenter.mask() ?? null,
      filterFrame: (frame) => (cameraLook ? cameraLook.filter(frame) : frame),
    }),
    layout: createLayoutPainter({ images }),
    transition: createTransitionClock({ onMove: switchSounds.note }),
    overlay: createOverlayDrawer(images),
    ticker: createTicker(),
  };
  const compositor = createCompositor($('#output'), getScene, painters, { onFrameError: frameErrorMessage });
  const autoFrame = wireAutoFrame({ state, compositor, picturePanel });
  framer = autoFrame.framer;
  cameraLook = wireCameraLook({ state, compositor, tracker: autoFrame.tracker });
  look = wireLook({ state, compositor });
  wireLayout({ state, keys });
  wireTicker({ state, keys });
  const whooshPanel = mountWhooshPanel(state);
  scenes = wireScenes({ state, keys, look, cameraLooks: cameraLook, images });
  const media = wireMedia({ state, compositor });
  const videoSizePanel = mountVideoSizePanel(state, { onBigger: media.use4kCamera });
  overlays = wireOverlays({ state, images, getScene, cameraTrack: media.session.cameraTrack });
  const source = wireSource({ state, compositor, session: media.session, onTarget: zoom.setTarget });
  const controller = wireRecording({
    state,
    session: liveTracks({ state, media, source }),
    compositor,
    switchSounds,
    chooseScreen: source.chooseScreen,
    onLock: (locked) => {
      inTake = locked;
      media.setLocked(locked);
      picturePanel.setLocked(locked);
      videoSizePanel.setLocked(locked);
      source.setLocked(locked);
      whooshPanel.setLocked(locked);
    },
  });

  api.app.onClosing(() => closeSafely([() => controller.stopAndWait(), () => state.flush()], api.app.readyToQuit));

  await media.start();
  // Before the screen, which may take a moment to open. A recovered take may have had computer
  // sound, so it only gets the loudness part of the clean-up (R56).
  offerRecovery(state.get().outputFolder, voiceModeFor({ cleanUp: state.get().voiceCleanUp, computerSound: true }));
  await source.start();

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
      encoderWarm: controller.encoderWarm,
      autoFrame: () => ({ following: framer.following(), framing: framer.framing(state.get()) }),
      segmenterReady: () => look.segmenter.ready(),
      cameraLookProblem: () => cameraLook.problem()?.message ?? null,
      forceFace: (face) => cameraLook.forceFace(face),
      zoom: zoom.shown,
      forceMouse: zoom.forceMouse,
      bubble: () => bubbleItem(state.get(), OUTPUT_SIZES[state.get().format]),
    };
  }
  window.__takeOneReady = true;
}

boot();
