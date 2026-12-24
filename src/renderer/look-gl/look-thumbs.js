// The small pictures on the colour filter tiles: one still of your camera with each look on it.
// The work is done in look-worker.js, one tile at a time.
import { builtinLook } from '../../shared/builtin-looks.js';
import { cameraSourceRect } from '../scene/camera-fit.js';
import { frameSize } from '../scene/draw-crop.js';

export const THUMB = { w: 112, h: 63 };
const REST_MS = 25; // between tiles, so a busy PC keeps its time for the take

export function createLookThumbs({ ask, loadLut }) {
  let ready = false; // the worker has a still
  let waiting = null; // called when the next still is in
  let run = 0;

  async function keepStill(frame, mirror, done) {
    const r = cameraSourceRect(frameSize(frame), THUMB, { zoom: 1, panX: 0, panY: 0 });
    const size = { resizeWidth: THUMB.w, resizeHeight: THUMB.h, resizeQuality: 'medium' };
    try {
      const bitmap = await createImageBitmap(frame, r.sx, r.sy, r.sw, r.sh, size);
      await ask('still', { bitmap, mirror, ...THUMB }, [bitmap]);
      ready = true;
      done();
    } catch {
      waiting ??= done; // that frame was no good: use the next one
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
      if (fresh || !ready) await new Promise((done) => { waiting = done; });
      for (const tile of tiles) {
        if (mine !== run) return;
        try {
          await drawTile(tile);
        } catch { /* a LUT file that can't be read keeps an empty tile; choosing it says why */ }
        await new Promise((done) => { setTimeout(done, REST_MS); });
      }
    },
    stop() { run += 1; },
  };
}
