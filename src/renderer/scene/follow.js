// How the auto-frame aim follows your face: it stays still while your face is near its spot (a
// comfort zone), glides over smoothly when you clearly move, then stops. The face position is
// steadied first, because the face-finder's guess wobbles a little from one check to the next.

/** startAt: how far off (share of the picture) before it moves; glideSec: about how long it takes. */
export const FOLLOW_STYLES = {
  calm: { startAt: 0.12, glideSec: 0.9 },
  normal: { startAt: 0.07, glideSec: 0.6 },
  quick: { startAt: 0.03, glideSec: 0.3 },
};
const STOP_AT = 0.015; // close enough: stop gliding
const STEADY_SEC = 0.25; // half-life of the averaging that steadies the face position

/** A fresh start: centred, and moving, so the first face found is centred precisely. */
export const startFollow = () => ({ pan: { panX: 0, panY: 0 }, vel: { panX: 0, panY: 0 }, steady: null, moving: true });

const ease = (from, to, dtSec) => from + (to - from) * (1 - 0.5 ** (dtSec / STEADY_SEC));

/** One step of a critically damped spring (as in Unity's SmoothDamp): no jolt, no overshoot. */
export function spring(x, v, target, smoothSec, dtSec) {
  const omega = 2 / smoothSec;
  const k = omega * dtSec;
  const decay = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
  const change = x - target;
  const push = (v + omega * change) * dtSec;
  const next = target + (change + push) * decay;
  if (target - x > 0 === next > target) return [target, 0]; // would pass the target: stop on it
  return [next, (v - omega * push) * decay];
}

/**
 * One step. target: the pan that puts the face on its spot. scale: how much of the picture one
 * unit of pan is on each axis (see panScale), so the zones mean the same in every shape.
 */
export function followStep(state, target, scale, dtSec, style) {
  const prev = state.steady ?? target;
  const steady = { panX: ease(prev.panX, target.panX, dtSec), panY: ease(prev.panY, target.panY, dtSec) };
  const { pan, vel } = state;
  const gap = Math.hypot((steady.panX - pan.panX) * scale.x, (steady.panY - pan.panY) * scale.y);
  const moving = state.moving ? gap > STOP_AT : gap > style.startAt;
  if (!moving) return { pan, vel: { panX: 0, panY: 0 }, steady, moving };
  const [panX, vx] = spring(pan.panX, vel.panX, steady.panX, style.glideSec, dtSec);
  const [panY, vy] = spring(pan.panY, vel.panY, steady.panY, style.glideSec, dtSec);
  return { pan: { panX, panY }, vel: { panX: vx, panY: vy }, steady, moving };
}
