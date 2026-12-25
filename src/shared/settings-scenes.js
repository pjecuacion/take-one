// Scenes (0.16.0): saved setups with a name and a key, and the keys that work from any app.
// Shared by the main process and the page.
import { keyProblem } from './key-names.js';
import { normalizeCameraLook } from './settings-camera-look.js';
import { normalizeLayout } from './settings-layout.js';
import { normalizeBackground, normalizeBubble, normalizePlace } from './settings-look.js';
import { normalizeScreen, SCREEN_BUBBLE_PLACES } from './settings-source.js';

export const MAX_SCENES = 9;
export const MAX_SCENE_NAME = 40;
export const DEFAULT_KEYS = {
  'layout-camera': 'Control+1', 'layout-side': 'Control+2', 'layout-bubble': 'Control+3', 'layout-next': 'Control+Alt+K',
  zoom: 'Control+Alt+Z', ticker: 'Control+Alt+T',
};
const KEY_NAMES = {
  'layout-camera': 'Just you', 'layout-side': 'Side by side', 'layout-bubble': 'Bubble', 'layout-next': 'Next layout', zoom: 'Zoom to mouse',
  ticker: 'Ticker',
};

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const goodKey = (key) => (typeof key === 'string' && !keyProblem(key) ? key : null);
const places = (v, defaults) => Object.fromEntries(
  Object.keys(SCREEN_BUBBLE_PLACES).map((f) => [f, normalizePlace(v?.[f], defaults?.[f])]),
);

/** The part of the settings a scene remembers. Works on the settings and on a saved scene alike. */
export function setupOf(v, luts = v?.cameraLook?.luts) {
  const s = isObject(v) ? v : {};
  const { luts: _l, favourites: _f, ...cameraLook } = normalizeCameraLook({ ...s.cameraLook, luts });
  const { fill, zoom } = normalizeScreen(s.screen);
  return {
    layout: normalizeLayout(s.layout),
    bubble: normalizeBubble(s.bubble),
    bubblePlace: places(s.bubblePlace),
    screenBubblePlace: places(s.screenBubblePlace, SCREEN_BUBBLE_PLACES),
    background: normalizeBackground(s.background),
    cameraLook,
    screen: { fill, zoom },
  };
}

/** The settings with a scene's setup in place. Cameras, screens, sound, shape and layers stay. */
export function applySetup(settings, setup) {
  const now = setupOf(setup, settings.cameraLook.luts);
  return {
    ...settings,
    ...now,
    cameraLook: { ...settings.cameraLook, ...now.cameraLook },
    screen: { ...settings.screen, ...now.screen },
  };
}

export const isChanged = (settings, scene) => JSON.stringify(setupOf(settings)) !== JSON.stringify(setupOf(scene.setup, settings.cameraLook.luts));

/** Every key in use: [{ action, name, key }]. A scene's action is 'scene:<id>'. */
export function keysInUse({ keys, scenes }) {
  return [
    ...Object.entries(keys).map(([action, key]) => ({ action, name: KEY_NAMES[action], key })),
    ...scenes.map(({ id, name, key }) => ({ action: `scene:${id}`, name, key })),
  ].filter(({ key }) => key);
}

/** The first free one of Ctrl+Alt+1 to 9, or null. */
export function freeSceneKey(settings) {
  const used = keysInUse(settings).map(({ key }) => key);
  return Array.from({ length: MAX_SCENES }, (_v, i) => `Control+Alt+${i + 1}`).find((key) => !used.includes(key)) ?? null;
}

export const cleanSceneName = (v) => (typeof v === 'string' ? v.trim().slice(0, MAX_SCENE_NAME) : '');

/** A key that is new in this version (not in v) stays empty when you already use it for something else. */
export function normalizeKeys(v, scenes) {
  const given = isObject(v) ? v : {};
  const yours = new Set([...Object.values(given), ...(Array.isArray(scenes) ? scenes : []).map((s) => s?.key)]);
  const usual = (action, key) => (action === 'ticker' && given[action] === undefined && yours.has(key) ? null : key);
  const pick = ([action, key]) => [action, given[action] === null ? null : goodKey(given[action]) ?? usual(action, key)];
  return Object.fromEntries(Object.entries(DEFAULT_KEYS).map(pick));
}

/** Repairs the saved scenes: at most 9, no double ids or keys. */
export function normalizeScenes(v, { keys, luts }) {
  const ids = new Set();
  const used = new Set(Object.values(keys));
  const out = [];
  for (const scene of Array.isArray(v) ? v : []) {
    if (!isObject(scene) || typeof scene.id !== 'string' || ids.has(scene.id) || out.length === MAX_SCENES) continue;
    const key = used.has(scene.key) ? null : goodKey(scene.key);
    ids.add(scene.id);
    used.add(key);
    out.push({ id: scene.id, name: cleanSceneName(scene.name) || `Scene ${out.length + 1}`, key, setup: setupOf(scene.setup, luts) });
  }
  return out;
}
