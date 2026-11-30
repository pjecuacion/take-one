// Turns the chosen Colour filter into a LUT: built-in looks are baked here, your own files are
// read through the main process and checked. Each LUT is made once and kept.
import { bakeLook } from '../../shared/builtin-looks.js';
import { parseCube } from '../../shared/cube-lut.js';
import { lutIdOf } from '../../shared/settings-camera-look.js';

export function createLutSource({ readLut }) {
  const cache = new Map();

  async function make(filter) {
    const id = lutIdOf(filter);
    if (id) return parseCube(await readLut(id));
    const lut = bakeLook(filter);
    if (!lut) throw new Error(`Unknown colour filter "${filter}".`);
    return lut;
  }

  return {
    /** 'none' → null; otherwise the LUT (rejects with a plain reason when a file can't be used). */
    async load(filter) {
      if (!filter || filter === 'none') return null;
      if (!cache.has(filter)) {
        const pending = make(filter);
        cache.set(filter, pending);
        pending.catch(() => cache.delete(filter)); // try again next time
      }
      return cache.get(filter);
    },
  };
}
