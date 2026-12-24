// Screen + camera layout added in 0.12.0: the camera as a bubble over the screen, or side by side
// with something behind both. Defaults and repair, shared by the main process and the page.
export const LAYOUT_MODES = ['bubble', 'side'];
export const CAMERA_SIDES = ['right', 'left'];
export const BEHIND = ['moving', 'picture', 'colour'];
/** Ready-made colours for the moving backgrounds; any other colour can be picked too. */
export const BACKGROUND_COLOURS = {
  Grey: '#9a9a9a', Blue: '#2f7df6', Teal: '#14b8a6', Green: '#22c55e', Orange: '#f97316', Red: '#ef4444', Purple: '#7c3aed',
};
export const MOTIONS = ['black', 'glow', 'waves', 'dots', 'ribbons'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const oneOf = (list, v, fallback) => (list.includes(v) ? v : fallback);

export function defaultLayout() {
  return {
    mode: 'bubble', cameraSide: 'right', behind: 'moving', motion: 'black', colour: BACKGROUND_COLOURS.Grey, speed: 0.4, picture: null,
  };
}

export function normalizeLayout(v) {
  const l = isObject(v) ? v : {};
  const d = defaultLayout();
  return {
    mode: oneOf(LAYOUT_MODES, l.mode, d.mode),
    cameraSide: oneOf(CAMERA_SIDES, l.cameraSide, d.cameraSide),
    behind: oneOf(BEHIND, l.behind, d.behind),
    motion: oneOf(MOTIONS, l.motion, d.motion),
    colour: typeof l.colour === 'string' && /^#[0-9a-f]{6}$/i.test(l.colour) ? l.colour : d.colour,
    speed: Number.isFinite(l.speed) ? Math.min(1, Math.max(0, l.speed)) : d.speed,
    picture: typeof l.picture === 'string' && l.picture ? l.picture : null,
  };
}

/** Two boxes only fit in 16:9, and need both a screen and a camera. */
export const canSideBySide = (s) => s.source === 'screen+camera' && s.format === 'landscape';
export const isSideBySide = (s) => canSideBySide(s) && s.layout?.mode === 'side';
