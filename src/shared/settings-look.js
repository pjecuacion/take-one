// The "look" settings added in 0.2.0: background, camera bubble and bubble positions.
// Defaults and repair, shared by the main process and the page.

export const BG_MODES = ['none', 'blur', 'picture', 'colour', 'green'];
export const BUBBLE_SHAPES = ['full', 'circle', 'rounded'];
export const BUBBLE_AROUND = ['colour', 'picture', 'blur'];
export const BUBBLE_BORDERS = ['none', 'line', 'laser'];
export const LASER_STYLES = ['rainbow', 'neon', 'sweep'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const oneOf = (list, v, fallback) => (list.includes(v) ? v : fallback);
const clamp = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
const colour = (v, fallback) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback);
const text = (v) => (typeof v === 'string' && v ? v : null);

export function defaultBackground() {
  return { mode: 'none', blur: 0.6, picture: null, colour: '#1f2937' };
}

export function defaultBubble() {
  return {
    shape: 'full', around: 'colour', aroundColour: '#111827', aroundPicture: null,
    border: 'none', borderColour: '#ffffff', borderWidth: 10, laserStyle: 'rainbow',
  };
}

export const defaultPlace = () => ({ cx: 0.5, cy: 0.5, size: 0.7 });

export function normalizeBackground(v) {
  const b = isObject(v) ? v : {};
  const d = defaultBackground();
  return {
    mode: oneOf(BG_MODES, b.mode, d.mode),
    blur: clamp(b.blur, 0, 1, d.blur),
    picture: text(b.picture),
    colour: colour(b.colour, d.colour),
  };
}

export function normalizeBubble(v) {
  const b = isObject(v) ? v : {};
  const d = defaultBubble();
  return {
    shape: oneOf(BUBBLE_SHAPES, b.shape, d.shape),
    around: oneOf(BUBBLE_AROUND, b.around, d.around),
    aroundColour: colour(b.aroundColour, d.aroundColour),
    aroundPicture: text(b.aroundPicture),
    border: oneOf(BUBBLE_BORDERS, b.border, d.border),
    borderColour: colour(b.borderColour, d.borderColour),
    borderWidth: clamp(b.borderWidth, 1, 60, d.borderWidth),
    laserStyle: oneOf(LASER_STYLES, b.laserStyle, d.laserStyle),
  };
}

export function normalizePlace(v) {
  const p = isObject(v) ? v : {};
  const d = defaultPlace();
  return { cx: clamp(p.cx, 0, 1, d.cx), cy: clamp(p.cy, 0, 1, d.cy), size: clamp(p.size, 0.15, 1, d.size) };
}
