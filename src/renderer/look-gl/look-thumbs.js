// The small pictures on the colour filter tiles: one still of your camera with each look on it.
// The work is done in look-worker.js, one tile at a time.
import { builtinLook } from '../../shared/builtin-looks.js';
import { cameraSourceRect } from '../scene/camera-fit.js';
import { frameSize } from '../scene/draw-crop.js';

export const THUMB = { w: 112, h: 63 };
const REST_MS = 25; // between tiles, so a busy PC keeps its time for the take
const RETRY_MS = 300;
const TROUBLE_MS = 2000; // say so when there's still no picture after this long

/** onTrouble(on): the pictures can't be drawn right now, or they can again. */
export function createLookThumbs({ ask, loadLut, onTrouble = () => {}, now = () => performance.now() }) {
  let ready = false; // the worker has a still
  let waiting = null; // called when the next still is in
  let run = 0;
  let askedMs = 0;
  let troubled = false;

  function trouble(on) {
    if (on !== troubled) onTrouble(on);
    troubled = on;
  }

  async function keepStill(frame, mirror, done) {
    const crop = cameraSourceRect(frameSize(frame), THUMB, { zoom: 1, panX: 0, panY: 0 });
    try {
      const copy = frame.clone();
      await ask('still', { frame: copy, crop, mirror, ...THUMB }, [copy]);
      ready = true;
      trouble(false);
      done();
    } catch { // that frame was no good, or the PC is short of memory (BUG-036): use a later one
      if (now() - askedMs > TROUBLE_MS) trouble(true);
      setTimeout(() => { waiting ??= done; }, RETRY_MS);
    }
  }

  async function drawTile({ filter, canvas }) {
    const lut = filter === 'none' || builtinLook(filter) ? null : await loadLut(filter);
    const pixels = await ask('tile', { look: filter, lut });
    canvas.getContext('2d').putImageData(new ImageData(pixels, THUMB.w, THUMB.h), 0, 0);
  }

  return {
    /** Give it every camera frame; it only uses one when a new still was asked for. */
    offer(frame, mirror) {
      if (!waiting) return;
      const done = waiting;
      waiting = null;
      keepStill(frame, mirror, done);
    },
    /** Draw the tiles [{ filter, canvas }]. fresh: take a new still first. A newer call stops this one. */
    async draw(tiles, { fresh }) {
      run += 1;
      const mine = run;
      if (fresh || !ready) {
        askedMs = now();
        await new Promise((done) => { waiting = done; });
      }
      for (const tile of tiles) {
        if (mine !== run) return;
        try {
          await drawTile(tile);
        } catch { /* a LUT file that can't be read keeps an empty tile; choosing it says why */ }
        await new Promise((done) => { setTimeout(done, REST_MS); });
      }
    },
    stop() {
      run += 1;
      trouble(false);
    },
  };
}
