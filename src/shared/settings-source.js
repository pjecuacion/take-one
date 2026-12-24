// Screen-recording settings added in 0.3.0: which source, the chosen screen, and where the camera
// bubble sits in the screen modes. Defaults and repair, shared by the main process and the page.
/** How far zoom to the mouse zooms in (R94). */
export const ZOOM_AMOUNTS = [1.5, 2, 2.5];
export const SOURCES = ['camera', 'screen+camera', 'screen'];

/** Screen + camera and Screen only record a screen; Camera doesn't. */
export const isScreenSource = (source) => source === 'screen+camera' || source === 'screen';

/** Bubble spot in the screen modes: bottom-right, or bottom-centre in 9:16 (below the screen). */
export const SCREEN_BUBBLE_PLACES = {
  landscape: { cx: 0.86, cy: 0.78, size: 0.3 },
  portrait: { cx: 0.5, cy: 0.8, size: 0.45 },
  square: { cx: 0.8, cy: 0.8, size: 0.32 },
  feed: { cx: 0.8, cy: 0.82, size: 0.34 },
};

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => (typeof v === 'string' && v ? v : null);
const colour = (v, fallback) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback);

export function defaultScreen() {
  return { id: null, name: null, sound: true, fill: '#0f1115', zoom: ZOOM_AMOUNTS[0] };
}

export const normalizeSource = (v) => (SOURCES.includes(v) ? v : 'camera');

export function normalizeScreen(v) {
  const s = isObject(v) ? v : {};
  const d = defaultScreen();
  return {
    id: text(s.id),
    name: text(s.name),
    sound: typeof s.sound === 'boolean' ? s.sound : d.sound,
    fill: colour(s.fill, d.fill),
    zoom: ZOOM_AMOUNTS.includes(s.zoom) ? s.zoom : d.zoom,
  };
}
