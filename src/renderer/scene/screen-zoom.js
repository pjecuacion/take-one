// Zoom to the mouse (0.15.0): which part of the recorded screen to show. Plain maths, no drawing.
// The zoom keeps an anchor (0…1 on each axis): 0 shows the left or top edge, 1 the right or bottom one.
// Any anchor is a view inside the screen, so nothing past its edge can ever show.
import { spring } from './follow.js';
import { glide, SWITCH_MS } from './transition.js';

const REST = 0.3; // the mouse can move this far from the middle (share of the view) before it follows
const FOLLOW_SEC = 0.35; // about how long it takes to catch up
const MAX_STEP_SEC = 0.1; // after a hiccup, carry on gently instead of jumping
const MIDDLE = { x: 0.5, y: 0.5 };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const middleOf = (anchor, zoom) => anchor + (0.5 - anchor) / zoom;

/** The anchor that keeps the mouse near the middle, moving no further than needed. */
function anchorFor(mouse, anchor, zoom) {
  const reach = REST / zoom;
  const middle = clamp(middleOf(anchor, zoom), mouse - reach, mouse + reach);
  return clamp((middle - 0.5 / zoom) / (1 - 1 / zoom), 0, 1);
}

/** The part to show, in the screen's own pixels: always the screen's shape. */
export function screenPart(size, view) {
  if (!view) return { sx: 0, sy: 0, sw: size.w, sh: size.h };
  const sw = size.w / view.zoom;
  const sh = size.h / view.zoom;
  return { sx: view.x * (size.w - sw), sy: view.y * (size.h - sh), sw, sh };
}

export function createScreenZoom() {
  let now = { zoom: 1, ...MIDDLE };
  let speed = { x: 0, y: 0 };
  let move = null; // { from, to, startMs }: a zoom in or out
  let goal = 1;
  let lastMs = 0;

  function follow(mouse, dtSec) {
    for (const axis of ['x', 'y']) {
      const target = anchorFor(mouse[axis], now[axis], goal);
      [now[axis], speed[axis]] = spring(now[axis], speed[axis], target, FOLLOW_SEC, dtSec);
    }
  }

  /** Call for every frame. amount: 1 is off. mouse: { x, y } (0…1 of the screen). null: the whole screen. */
  return function step({ amount, mouse }, timeMs) {
    const dtSec = clamp((timeMs - lastMs) / 1000, 0, MAX_STEP_SEC);
    lastMs = timeMs;
    if (amount !== goal) {
      if (now.zoom === 1) { // nothing is zoomed yet, so the anchor can start on the mouse
        now = { zoom: 1, x: mouse?.x ?? 0.5, y: mouse?.y ?? 0.5 };
        speed = { x: 0, y: 0 };
      }
      goal = amount;
      move = { from: now.zoom, startMs: timeMs };
    }
    if (move) {
      const p = (timeMs - move.startMs) / SWITCH_MS;
      now.zoom = p >= 1 ? goal : move.from + (goal - move.from) * glide(p);
      if (p >= 1) move = null;
    }
    if (goal > 1 && mouse) follow(mouse, dtSec);
    return now.zoom === 1 ? null : { ...now };
  };
}
