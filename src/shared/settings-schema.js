// Settings shape, defaults and repair. Shared by the main process and the page.
import {
  defaultBackground, defaultBubble, defaultPlace, fillSpotZoom, normalizeBackground, normalizeBubble, normalizePlace,
} from './settings-look.js';
import {
  defaultScreen, normalizeScreen, normalizeSource, SCREEN_BUBBLE_PLACES,
} from './settings-source.js';
import { defaultCameraLook, normalizeCameraLook } from './settings-camera-look.js';
import { defaultLayout, normalizeLayout } from './settings-layout.js';
import { DEFAULT_KEYS, normalizeKeys, normalizeScenes } from './settings-scenes.js';
import { defaultTicker, normalizeTicker } from './settings-ticker.js';
import { DEFAULT_VIDEO_SIZE, VIDEO_SIZES } from './video-size.js';
import { defaultWhoosh, normalizeWhoosh } from './whoosh.js';

export const SETTINGS_VERSION = 1;
export const FORMATS = ['landscape', 'portrait', 'square', 'feed'];
export const OVERLAY_TYPES = ['text', 'box', 'ellipse', 'triangle', 'star', 'arrow', 'image', 'laser'];
export const AUTO_FRAME_FOLLOWS = ['calm', 'normal', 'quick']; // how eagerly auto-frame follows you

const perFormat = (make) => Object.fromEntries(FORMATS.map((f) => [f, make(f)]));

export function defaultSettings(outputFolder) {
  return {
    version: SETTINGS_VERSION,
    source: 'camera',
    camera: { id: null, label: null },
    camera4k: false, // ask the camera for its 4K picture (R132)
    mic: { id: null, label: null },
    noiseReduction: false,
    voiceCleanUp: true, // after Stop: YouTube loudness, less rumble and hiss, the OBS EQ (R54)
    format: 'landscape',
    videoSize: DEFAULT_VIDEO_SIZE, // how sharp the saved video is (R135)
    mirror: false, // the preview is the recording: mirrored would flip any writing behind you
    grid: true, // 3×3 guide lines, in the preview only (R53)
    autoFrame: false,
    autoFrameFollow: 'calm',
    framing: { zoom: 1, panX: 0, panY: 0 },
    countdown: true,
    outputFolder,
    overlays: perFormat(() => []),
    background: defaultBackground(),
    bubble: defaultBubble(),
    cameraLook: defaultCameraLook(), // soft skin, face light, colour filter: all off (R77–R80)
    bubblePlace: perFormat(() => defaultPlace()),
    screen: defaultScreen(),
    screenBubblePlace: perFormat((f) => ({ ...SCREEN_BUBBLE_PLACES[f] })),
    layout: defaultLayout(), // bubble, or side by side with a background (R82)
    whoosh: defaultWhoosh(), // the sound of a change of layout, in the saved video (R118)
    ticker: defaultTicker(), // the scrolling bar (R125)
    scenes: [], // saved setups: { id, name, key, setup } (R99)
    activeScene: null, // the id of the scene chosen last
    keys: { ...DEFAULT_KEYS }, // the other keys that work from any app (R103)
  };
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => (typeof v === 'string' && v ? v : null);
const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
const clamp = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
const objectOr = (v) => (isObject(v) ? v : {});

function device(v) {
  return isObject(v) ? { id: text(v.id), label: text(v.label) } : { id: null, label: null };
}

function framing(v) {
  const f = objectOr(v);
  return { zoom: clamp(f.zoom, 1, 3, 1), panX: clamp(f.panX, -1, 1, 0), panY: clamp(f.panY, -1, 1, 0) };
}

function overlayList(v) {
  if (!Array.isArray(v)) return [];
  return v.filter((o) => isObject(o) && typeof o.id === 'string' && OVERLAY_TYPES.includes(o.type));
}

/** The saved settings with a zoom in every spot, scenes included. */
function withSpotZooms(saved) {
  const { zoom } = framing(saved.framing);
  const scenes = Array.isArray(saved.scenes)
    ? saved.scenes.map((s) => (isObject(s) ? { ...s, setup: fillSpotZoom(s.setup, zoom) } : s)) : saved.scenes;
  return { ...fillSpotZoom(saved, zoom), scenes };
}

export function normalizeSettings(saved, outputFolder) {
  const d = defaultSettings(outputFolder);
  if (!isObject(saved)) return d;
  const raw = withSpotZooms(saved);
  const overlays = objectOr(raw.overlays);
  const places = objectOr(raw.bubblePlace);
  const screenPlaces = objectOr(raw.screenBubblePlace);
  const cameraLook = normalizeCameraLook(raw.cameraLook);
  const keys = normalizeKeys(raw.keys, raw.scenes);
  const scenes = normalizeScenes(raw.scenes, { keys, luts: cameraLook.luts });
  return {
    ...d,
    source: normalizeSource(raw.source),
    camera: device(raw.camera),
    camera4k: bool(raw.camera4k, d.camera4k),
    mic: device(raw.mic),
    noiseReduction: bool(raw.noiseReduction, d.noiseReduction),
    voiceCleanUp: bool(raw.voiceCleanUp, d.voiceCleanUp),
    format: FORMATS.includes(raw.format) ? raw.format : d.format,
    videoSize: VIDEO_SIZES.includes(raw.videoSize) ? raw.videoSize : d.videoSize,
    mirror: bool(raw.mirror, d.mirror),
    grid: bool(raw.grid, d.grid),
    autoFrame: bool(raw.autoFrame, d.autoFrame),
    autoFrameFollow: AUTO_FRAME_FOLLOWS.includes(raw.autoFrameFollow) ? raw.autoFrameFollow : d.autoFrameFollow,
    framing: framing(raw.framing),
    countdown: bool(raw.countdown, d.countdown),
    outputFolder: text(raw.outputFolder) ?? d.outputFolder,
    overlays: perFormat((f) => overlayList(overlays[f])),
    background: normalizeBackground(raw.background),
    bubble: normalizeBubble(raw.bubble),
    cameraLook,
    bubblePlace: perFormat((f) => normalizePlace(places[f])),
    screen: normalizeScreen(raw.screen),
    screenBubblePlace: perFormat((f) => normalizePlace(screenPlaces[f], SCREEN_BUBBLE_PLACES[f])),
    layout: normalizeLayout(raw.layout),
    whoosh: normalizeWhoosh(raw.whoosh),
    ticker: normalizeTicker(raw.ticker),
    scenes,
    activeScene: scenes.some(({ id }) => id === raw.activeScene) ? raw.activeScene : null,
    keys,
  };
}
