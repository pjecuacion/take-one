// Camera look settings → the numbers the graphics card uses. Pure maths, so it can be tested.

/**
 * Soft skin levels. amount: how much of the smoothed picture is used on skin (0…1).
 * range: how different two colours may be and still be blurred together (bigger = smoother,
 * but small details like freckles and stubble fade too). radius: blur size per 1080 lines.
 */
export const SOFT_SKIN = {
  off: { amount: 0, range: 0, radius: 0 },
  light: { amount: 0.55, range: 0.055, radius: 6 },
  medium: { amount: 0.8, range: 0.075, radius: 8 },
  strong: { amount: 0.95, range: 0.1, radius: 11 },
};

/** At full face light the face is lifted this much towards white (screen-style, never clips). */
export const MAX_FACE_LIFT = 0.32;

/** Blur radius in camera pixels: scales with the picture height so 720p and 4K look the same. */
export const blurRadius = (level, heightPx) => (SOFT_SKIN[level]?.radius ?? 0) * (heightPx / 1080);

/**
 * The area around your face, in camera pixels: an ellipse a bit bigger than the face box
 * (forehead, cheeks, chin and a little of the neck). face = { cx, cy, size } as fractions of the
 * picture, size = face height ÷ picture height (from the face finder).
 */
export function faceEllipse(face, src, grow = 1) {
  if (!face) return null;
  const h = face.size * src.h;
  return {
    x: face.cx * src.w,
    y: face.cy * src.h + 0.08 * h, // the box sits high; reach down to the chin
    rx: 0.78 * h * grow,
    ry: 0.98 * h * grow,
  };
}

/** Glide the face area towards the newest face, so it doesn't jump when the finder updates. */
export function easeFace(prev, next, k = 0.25) {
  if (!next) return prev;
  if (!prev) return { ...next };
  const mix = (a, b) => a + (b - a) * k;
  return { cx: mix(prev.cx, next.cx), cy: mix(prev.cy, next.cy), size: mix(prev.size, next.size) };
}

/** Everything the final shader pass needs, from the camera look settings and the face. */
export function lookUniforms(look, face, src) {
  const skin = SOFT_SKIN[look.softSkin] ?? SOFT_SKIN.off;
  const lift = look.faceLight * MAX_FACE_LIFT;
  return {
    smooth: skin.amount,
    range: skin.range,
    radius: blurRadius(look.softSkin, src.h),
    skinArea: faceEllipse(face, src, 1.15),
    lift: face ? lift : 0, // no face found yet: nothing to light
    lightArea: faceEllipse(face, src, 1.35),
    lutMix: look.filter === 'none' ? 0 : look.filterStrength,
  };
}
