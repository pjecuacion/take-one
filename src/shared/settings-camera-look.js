// The "camera look" settings added in 0.11.0: soft skin, face light and the colour filter.
// Defaults and repair, shared by the main process and the page. Everything starts off.
import { BUILTIN_LOOK_IDS } from './builtin-looks.js';

export const SOFT_SKIN_LEVELS = ['off', 'light', 'medium', 'strong'];
export const MAX_LUTS = 40;
export const LUT_ID = /^[0-9a-f]{12}$/;
const MAX_NAME = 60;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const clamp = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);

/** 'lut:abc…' → 'abc…' for your own LUT files; null for built-ins and "none". */
export const lutIdOf = (filter) => (typeof filter === 'string' && filter.startsWith('lut:') ? filter.slice(4) : null);
export const lutFilter = (id) => `lut:${id}`;

export function defaultCameraLook() {
  return { softSkin: 'off', faceLight: 0, filter: 'none', filterStrength: 1, luts: [], favourites: [] };
}

/** Your own LUT files: valid ids only, no repeats, a readable name, at most MAX_LUTS. */
export function normalizeLuts(v) {
  if (!Array.isArray(v)) return [];
  const seen = new Set();
  const out = [];
  for (const item of v) {
    if (!isObject(item) || !LUT_ID.test(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, MAX_NAME) : 'My LUT';
    out.push({ id: item.id, name });
    if (out.length === MAX_LUTS) break;
  }
  return out;
}

function filterExists(filter, luts) {
  const id = lutIdOf(filter);
  return BUILTIN_LOOK_IDS.includes(filter) || Boolean(id && luts.some((l) => l.id === id));
}

/** Starred filters: only ones that exist, no repeats, in the order they were starred. */
export function normalizeFavourites(v, luts) {
  return Array.isArray(v) ? [...new Set(v)].filter((f) => filterExists(f, luts)) : [];
}

export function normalizeCameraLook(v) {
  const c = isObject(v) ? v : {};
  const d = defaultCameraLook();
  const luts = normalizeLuts(c.luts);
  return {
    softSkin: SOFT_SKIN_LEVELS.includes(c.softSkin) ? c.softSkin : d.softSkin,
    faceLight: clamp(c.faceLight, 0, 1, d.faceLight),
    filter: filterExists(c.filter, luts) ? c.filter : 'none',
    filterStrength: clamp(c.filterStrength, 0, 1, d.filterStrength),
    luts,
    favourites: normalizeFavourites(c.favourites, luts),
  };
}

/** True when any part of the camera look changes the picture (otherwise frames pass straight through). */
export const cameraLookActive = (look) =>
  look.softSkin !== 'off' || look.faceLight > 0 || (look.filter !== 'none' && look.filterStrength > 0);

/** Soft skin and face light work around your face, so the face finder must run. */
export const cameraLookNeedsFace = (look) => look.softSkin !== 'off' || look.faceLight > 0;
