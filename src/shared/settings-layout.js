// Screen + camera layouts: the camera as a bubble over the screen, side by side with something
// behind both (0.12.0), or just you, filling the picture (0.13.0). Defaults and repair, shared by the main process and the page.
import { normalizeSpot } from './settings-look.js';

export const LAYOUT_MODES = ['camera', 'side', 'bubble'];
export const CAMERA_SIDES = ['right', 'left'];
export const BEHIND = ['moving', 'picture', 'colour'];
/** Ready-made colours for the moving backgrounds; any other colour can be picked too. */
export const BACKGROUND_COLOURS = {
  Grey: '#9a9a9a', Blue: '#2f7df6', Teal: '#14b8a6', Green: '#22c55e', Orange: '#f97316', Red: '#ef4444', Purple: '#7c3aed',
};
/** How a switch between layouts moves. */
export const TRANSITIONS = ['pop', 'push', 'fade', 'cut'];
export const MOTIONS = ['black', 'plus', 'dashes', 'lines', 'squares', 'rings', 'glow', 'waves', 'dots', 'ribbons'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const amount = (v, fallback) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback);
const oneOf = (list, v, fallback) => (list.includes(v) ? v : fallback);

export function defaultLayout() {
  return {
    mode: 'bubble', cameraSide: 'right', behind: 'moving', motion: 'black', colour: BACKGROUND_COLOURS.Grey, speed: 0.4,
    strength: 0.5, // how clearly the shapes of a moving background show: 0.5 is as designed
    picture: null,
    transition: 'pop',
    spot: null, // which part of the camera shows in Side by side (see normalizeSpot)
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
    speed: amount(l.speed, d.speed),
    strength: amount(l.strength, d.strength),
    transition: oneOf(TRANSITIONS, l.transition, d.transition),
    spot: normalizeSpot(l.spot),
    picture: typeof l.picture === 'string' && l.picture ? l.picture : null,
  };
}

/** Layouts are for 16:9: two boxes only fit there, and need both a screen and a camera. */
export const canSideBySide = (s) => s.source === 'screen+camera' && s.format === 'landscape';
export const isJustYou = (s) => canSideBySide(s) && s.layout?.mode === 'camera';
export const isSideBySide = (s) => canSideBySide(s) && s.layout?.mode === 'side';
