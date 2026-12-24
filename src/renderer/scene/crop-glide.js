// Which part of the camera picture to show while your box moves from one layout to another: it
// glides from the part last shown to the part the new layout wants, so your face doesn't jump.
import { moveCrop } from './transition.js';

export function createCropGlide() {
  let last = null; // { crop, k }: what was last drawn
  let from = null;
  let id = null;

  /** crop: what the new layout wants in its own box (home). view: null when nothing is moving. */
  return function glide(crop, home, box, src, view) {
    const target = { crop, k: crop.sw / home.w };
    if (!view) {
      last = target;
      return crop;
    }
    if (view.id !== id) {
      id = view.id;
      from = last ?? target;
    }
    const shown = moveCrop(from, target, box, src, view.progress);
    last = { crop: shown, k: shown.sw / box.w };
    return shown;
  };
}
