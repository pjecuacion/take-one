// Overlay data: defaults per type, and pure list changes (every function returns a new list).
import { OVERLAY_TYPES } from '../../shared/settings-schema.js';

export { OVERLAY_TYPES };

const LABELS = {
  text: 'Text', box: 'Box', ellipse: 'Circle', triangle: 'Triangle',
  star: 'Star', arrow: 'Arrow', image: 'Image', laser: 'Laser frame',
};

function defaults(type, out) {
  switch (type) {
    case 'text':
      return {
        text: 'Your text', font: 'Segoe UI', size: 72, color: '#ffffff', bold: true, outline: false,
        bg: true, bgColor: '#111827', bgOpacity: 0.8, bgRadius: 12, w: 400, h: 130,
      };
    case 'box': return { w: 480, h: 200, fill: '#e11d48', stroke: null, strokeWidth: 0, radius: 16 };
    case 'ellipse': return { w: 300, h: 300, fill: null, stroke: '#facc15', strokeWidth: 12 };
    case 'triangle': return { w: 300, h: 260, fill: '#facc15', stroke: null, strokeWidth: 0 };
    case 'star': return { w: 300, h: 300, fill: '#facc15', stroke: null, strokeWidth: 0 };
    case 'arrow': return { color: '#facc15', thickness: 14 };
    case 'image': return { src: '', naturalW: 400, naturalH: 400 };
    case 'laser':
      return {
        x: 24, y: 24, w: out.w - 48, h: out.h - 48,
        shape: 'rect', style: 'rainbow', color: '#ff2bd6', thickness: 10, glow: 1, speed: 1, radius: 28,
      };
    default:
      throw new Error(`Unknown overlay type: ${type}`);
  }
}

/** A new overlay, centred on the output unless `extra` places it. `extra.label` renames it. */
export function createOverlay(type, out, n, extra = {}) {
  const { label = LABELS[type], ...rest } = extra;
  const o = { id: `ov_${n}`, type, name: `${label} ${n}`, visible: true, opacity: 1, ...defaults(type, out), ...rest };
  if (type === 'arrow') {
    return {
      ...o,
      x1: o.x1 ?? out.w / 2 - 200, y1: o.y1 ?? out.h / 2,
      x2: o.x2 ?? out.w / 2 + 200, y2: o.y2 ?? out.h / 2,
    };
  }
  if (type === 'image' && rest.w === undefined) {
    o.w = Math.min(o.naturalW, out.w * 0.4);
    o.h = (o.w * o.naturalH) / o.naturalW;
  }
  return { ...o, x: o.x ?? (out.w - o.w) / 2, y: o.y ?? (out.h - o.h) / 2 };
}

export const addOverlay = (list, overlay) => [...list, overlay];

export const updateOverlay = (list, id, patch) => list.map((o) => (o.id === id ? { ...o, ...patch } : o));

export const removeOverlay = (list, id) => list.filter((o) => o.id !== id);

export const toggleVisible = (list, id) => list.map((o) => (o.id === id ? { ...o, visible: !o.visible } : o));

/** 'up' moves one step toward the front (later in the list), 'down' toward the back. */
export function moveLayer(list, id, dir) {
  const i = list.findIndex((o) => o.id === id);
  const j = dir === 'up' ? i + 1 : i - 1;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export function duplicateOverlay(list, id, newId) {
  const i = list.findIndex((o) => o.id === id);
  if (i < 0) return list;
  const src = list[i];
  const copy = src.type === 'arrow'
    ? { ...src, id: newId, x1: src.x1 + 40, y1: src.y1 + 40, x2: src.x2 + 40, y2: src.y2 + 40 }
    : { ...src, id: newId, x: src.x + 40, y: src.y + 40 };
  copy.name = `${src.name.replace(/ \d+$/, '')} ${newId.replace('ov_', '')}`;
  return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)];
}

/** The next free number across both formats' lists. */
export function nextOverlayNumber(lists) {
  const numbers = lists.flat().map((o) => Number(String(o.id).replace('ov_', ''))).filter(Number.isFinite);
  return numbers.length ? Math.max(...numbers) + 1 : 1;
}
