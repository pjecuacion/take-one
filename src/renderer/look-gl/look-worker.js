// Works out the looks off the main thread, so a take never waits for it: bakes a built-in look into
// a LUT, and draws the filter tiles' pictures from a still of the camera.
import { bakeLook, builtinLook } from '../../shared/builtin-looks.js';
import { sampleLut } from '../../shared/cube-lut.js';
import { colourPixels } from './colour-pixels.js';

let still = null; // RGBA pixels of the camera

const jobs = {
  bake: ({ look }) => bakeLook(look),
  still({ bitmap, w, h, mirror }) {
    const ctx = new OffscreenCanvas(w, h).getContext('2d');
    if (mirror) ctx.setTransform(-1, 0, 0, 1, w, 0);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    still = ctx.getImageData(0, 0, w, h).data;
  },
  tile({ look, lut }) {
    const colour = lut ? (c) => sampleLut(lut, c) : builtinLook(look)?.recipe ?? ((c) => c);
    return colourPixels(still, colour);
  },
};

self.onmessage = ({ data: { id, job, ...input } }) => {
  try {
    const result = jobs[job](input);
    const buffer = result?.data?.buffer ?? result?.buffer;
    self.postMessage({ id, result }, buffer ? [buffer] : []);
  } catch (err) {
    self.postMessage({ id, error: err.message });
  }
};
