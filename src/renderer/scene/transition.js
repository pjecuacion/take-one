// The motion between two layouts. Plain maths: (style, from, to, how far in time 0…1) → where
// everything is. from and to are views (see layout-view.js).
export const SWITCH_MS = 340; // Prince asked for snappier than the first 520
const POP_SCALE = 0.55; // how small the screen starts when it pops up
const POP_WAIT = 0.3; // it waits this long (share of the switch) while you move over

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const mixBox = (a, b, t) => Object.fromEntries(Object.keys(b).map((k) => [k, lerp(a[k], b[k], t)]));

/** Quick off the mark, soft landing, never past the end. */
export function glide(p) {
  const x = clamp01(p) ** 0.75;
  return x * x * (3 - 2 * x);
}
/** Goes a little past the end, then settles: the "pop". */
export function springy(p) {
  const x = clamp01(p) - 1;
  return 1 + 2.1 * x ** 3 + 1.1 * x ** 2;
}

/**
 * Where the screen waits while it isn't shown, next to where it will be (or was). A pop grows from
 * the outer edge, away from you, so it never covers your face.
 */
function hiddenScreen(box, style, { cameraOnLeft, out, bubble }) {
  if (style === 'push') return { ...box, x: cameraOnLeft ? out.w + 40 : -box.w - 40 };
  const w = box.w * POP_SCALE;
  const h = box.h * POP_SCALE;
  const outer = cameraOnLeft ? 1 : 0;
  return { x: box.x + (box.w - w) * (bubble ? 0.5 : outer), y: box.y + (box.h - h) / 2, w, h, r: box.r, alpha: 0 };
}

function moveScreen(style, from, to, p, where) {
  if (!from.screen && !to.screen) return null;
  if (from.screen && to.screen) return mixBox(from.screen, to.screen, glide(p));
  const pop = style === 'pop';
  if (to.screen) {
    const late = (p - POP_WAIT) / (1 - POP_WAIT);
    const box = mixBox(hiddenScreen(to.screen, style, where), to.screen, pop ? springy(late) : glide(p));
    return { ...box, alpha: pop ? clamp01(late * 8) : 1 };
  }
  const t = pop ? clamp01(p / 0.45) ** 2 : glide(p);
  const box = mixBox(from.screen, hiddenScreen(from.screen, style, where), t);
  return pop ? { ...box, alpha: from.screen.alpha * clamp01((1 - t) * 4) } : box;
}

/** In a pop you move out of the way first, or wait for the screen to go. */
function cameraTime(style, from, to, p) {
  if (style !== 'pop' || (from.screen && to.screen)) return p;
  return to.screen ? p / 0.75 : (p - 0.2) / 0.8;
}

/** progress: how far your box has moved (0…1); the camera picture inside it moves in step. */
export function moveView(style, from, to, p, where) {
  const bubble = [from.mode, to.mode].includes('bubble');
  const progress = glide(cameraTime(style, from, to, p));
  return {
    mode: to.mode,
    progress,
    camera: mixBox(from.camera, to.camera, progress),
    border: lerp(from.border, to.border, progress),
    fill: lerp(from.fill, to.fill, progress),
    screen: moveScreen(style, from, to, p, { ...where, bubble }),
    // Between just you and side by side the screen comes up in front of you; a bubble stays on top.
    screenOnTop: !bubble,
  };
}

/**
 * The part of the camera picture to show in a moving box. from and to: { crop, k }, k being camera
 * pixels per output pixel. Always the box's own shape (you never look stretched) and inside the picture.
 */
export function moveCrop(from, to, box, src, t) {
  const k = Math.min(from.k * (to.k / from.k) ** t, src.w / box.w, src.h / box.h);
  const sw = box.w * k;
  const sh = box.h * k;
  const middle = (c) => ({ x: c.sx + c.sw / 2, y: c.sy + c.sh / 2 });
  const a = middle(from.crop);
  const b = middle(to.crop);
  const inside = (v, room) => Math.min(room, Math.max(0, v));
  return { sx: inside(lerp(a.x, b.x, t) - sw / 2, src.w - sw), sy: inside(lerp(a.y, b.y, t) - sh / 2, src.h - sh), sw, sh };
}
