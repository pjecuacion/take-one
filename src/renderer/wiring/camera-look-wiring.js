// Connects the camera look (soft skin, face light, colour filter) to the UI, the face finder and
// the camera painter. The face finder is shared with auto-frame.
import { easeFace } from '../../shared/camera-look-params.js';
import { cameraLookActive, cameraLookNeedsFace, lutFilter, normalizeFavourites, normalizeLuts } from '../../shared/settings-camera-look.js';
import { createCameraLookStage } from '../look-gl/camera-look-stage.js';
import { createLookJobs } from '../look-gl/look-jobs.js';
import { createLookThumbs } from '../look-gl/look-thumbs.js';
import { createLutSource } from '../look-gl/lut-source.js';
import { mountCameraLookPanel } from '../ui/camera-look-panel.js';
import { showMessage } from '../ui/messages.js';

/** Electron wraps errors from the main process: keep only the reason. */
const plain = (err) => String(err?.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');

function lutActions(state) {
  const setLook = (fn) => state.update((s) => ({ ...s, cameraLook: { ...s.cameraLook, ...fn(s.cameraLook) } }));
  return {
    async addLut() {
      try {
        const picked = await window.takeOne.luts.pick();
        if (!picked) return;
        setLook((c) => ({ luts: normalizeLuts([...c.luts.filter((l) => l.id !== picked.id), picked]), filter: lutFilter(picked.id) }));
      } catch (err) {
        showMessage({ title: "That LUT file can't be used", detail: plain(err), tone: 'error', timeoutMs: 12_000 });
      }
    },
    removeLut(id) {
      setLook((c) => {
        const luts = c.luts.filter((l) => l.id !== id);
        return { luts, filter: 'none', favourites: normalizeFavourites(c.favourites, luts) };
      });
    },
  };
}

const FACE_FRAMES = 5; // enough for the face finder to check one

export function wireCameraLook({ state, compositor, tracker }) {
  const stage = createCameraLookStage();
  const ask = createLookJobs();
  const luts = createLutSource({ readLut: (id) => window.takeOne.luts.read(id), bakeLook: (look) => ask('bake', { look }) });
  const thumbs = createLookThumbs({
    ask,
    loadLut: luts.load,
    onTrouble: (on) => { document.querySelector('#look-tiles-trouble').hidden = !on; },
  });
  const panel = mountCameraLookPanel(state, { ...lutActions(state), thumbs });
  let face = null;
  let forcedFace = null; // tests only
  let shownFilter = null;
  const warmed = { stage: false, face: null }; // face: camera frames still to show the face finder

  if (stage.problem()) panel.setUnavailable(`The camera look isn't available on this PC: ${stage.problem().message}`);

  async function showFilter(filter) {
    shownFilter = filter;
    try {
      const lut = await luts.load(filter);
      if (shownFilter === filter) stage.setLut(lut);
    } catch (err) {
      if (shownFilter !== filter) return;
      stage.setLut(null);
      state.update((s) => ({ ...s, cameraLook: { ...s.cameraLook, filter: 'none' } }));
      showMessage({ title: "That colour filter can't be loaded", detail: plain(err), tone: 'error', timeoutMs: 12_000 });
    }
  }

  compositor.onCameraFrame((frame) => {
    const s = state.get();
    thumbs.offer(frame, s.mirror);
    if (warmed.stage === 'next') {
      stage.warmUp(frame);
      warmed.stage = true;
    }
    if (warmed.face > 0) {
      warmed.face -= 1;
      tracker.offer(frame);
    }
    if (!cameraLookNeedsFace(s.cameraLook)) return;
    if (!s.autoFrame) tracker.offer(frame); // with auto-frame on, it already offers every frame
    face = easeFace(face, forcedFace ?? tracker.face());
  });

  state.subscribe((s) => {
    if (s.cameraLook.filter !== shownFilter) showFilter(s.cameraLook.filter);
    if (!cameraLookNeedsFace(s.cameraLook)) face = null;
  });
  showFilter(state.get().cameraLook.filter);

  setInterval(() => {
    const look = state.get().cameraLook;
    const why = tracker.available() ? 'Looking for your face…' : "Face light needs the face finder, which couldn't start.";
    panel.setStatus(look.faceLight > 0 && !face ? why : null);
  }, 500);

  return {
    loadFilter: luts.load,
    /** Start what this look uses on a frame nobody sees: the first time is slow, and would pause a take. */
    warmUp(look) {
      if (cameraLookActive(look) && !warmed.stage) warmed.stage = 'next';
      if (cameraLookNeedsFace(look) && warmed.face === null) warmed.face = FACE_FRAMES;
    },
    /** For the camera painter: the frame with the look applied. */
    filter: (frame) => stage.apply(frame, state.get().cameraLook, face),
    problem: () => stage.problem(),
    forceFace(next) { forcedFace = next; },
  };
}
