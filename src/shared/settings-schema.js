// Settings shape, defaults and repair. Shared by the main process and the page.
import {
  defaultBackground, defaultBubble, defaultPlace, normalizeBackground, normalizeBubble, normalizePlace,
} from './settings-look.js';

export const SETTINGS_VERSION = 1;
export const FORMATS = ['landscape', 'portrait', 'square', 'feed'];
export const OVERLAY_TYPES = ['text', 'box', 'ellipse', 'triangle', 'star', 'arrow', 'image', 'laser'];

const perFormat = (make) => Object.fromEntries(FORMATS.map((f) => [f, make(f)]));

export function defaultSettings(outputFolder) {
  return {
    version: SETTINGS_VERSION,
    camera: { id: null, label: null },
    mic: { id: null, label: null },
    noiseReduction: false,
    format: 'landscape',
    mirror: false, // the preview is the recording: mirrored would flip any writing behind you
    autoFrame: false,
    framing: { zoom: 1, panX: 0, panY: 0 },
    countdown: true,
    outputFolder,
    overlays: perFormat(() => []),
    background: defaultBackground(),
    bubble: defaultBubble(),
    bubblePlace: perFormat(() => defaultPlace()),
  };
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v) => (typeof v === 'string' && v ? v : null);
const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
const clamp = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);

function device(v) {
  return isObject(v) ? { id: text(v.id), label: text(v.label) } : { id: null, label: null };
}

function framing(v) {
  const f = isObject(v) ? v : {};
  return { zoom: clamp(f.zoom, 1, 3, 1), panX: clamp(f.panX, -1, 1, 0), panY: clamp(f.panY, -1, 1, 0) };
}

function overlayList(v) {
  if (!Array.isArray(v)) return [];
  return v.filter((o) => isObject(o) && typeof o.id === 'string' && OVERLAY_TYPES.includes(o.type));
}

export function normalizeSettings(raw, outputFolder) {
  const d = defaultSettings(outputFolder);
  if (!isObject(raw)) return d;
  const overlays = isObject(raw.overlays) ? raw.overlays : {};
  const places = isObject(raw.bubblePlace) ? raw.bubblePlace : {};
  return {
    ...d,
    camera: device(raw.camera),
    mic: device(raw.mic),
    noiseReduction: bool(raw.noiseReduction, d.noiseReduction),
    format: FORMATS.includes(raw.format) ? raw.format : d.format,
    mirror: bool(raw.mirror, d.mirror),
    autoFrame: bool(raw.autoFrame, d.autoFrame),
    framing: framing(raw.framing),
    countdown: bool(raw.countdown, d.countdown),
    outputFolder: text(raw.outputFolder) ?? d.outputFolder,
    overlays: perFormat((f) => overlayList(overlays[f])),
    background: normalizeBackground(raw.background),
    bubble: normalizeBubble(raw.bubble),
    bubblePlace: perFormat((f) => normalizePlace(places[f])),
  };
}
