// Overlay geometry in output pixels: bounds, hit tests, handles, resizing, screen ↔ canvas.

const ARROW_TOLERANCE = 12;
const LASER_TOLERANCE = 16;

export function bounds(o) {
  if (o.type !== 'arrow') return { x: o.x, y: o.y, w: o.w, h: o.h };
  const pad = o.thickness * 2;
  const x = Math.min(o.x1, o.x2) - pad;
  const y = Math.min(o.y1, o.y2) - pad;
  return { x, y, w: Math.abs(o.x2 - o.x1) + pad * 2, h: Math.abs(o.y2 - o.y1) + pad * 2 };
}

function distanceToSegment(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/** Within `band` px of an ellipse's outline (close enough for a ring you click on). */
function onRing(o, p, band) {
  const rx = o.w / 2;
  const ry = o.h / 2;
  const d = Math.hypot((p.x - o.x - rx) / rx, (p.y - o.y - ry) / ry);
  return Math.abs(d - 1) * Math.min(rx, ry) <= band;
}

export function hits(o, p) {
  if (o.type === 'arrow') {
    return distanceToSegment(p, { x: o.x1, y: o.y1 }, { x: o.x2, y: o.y2 }) <= o.thickness / 2 + ARROW_TOLERANCE;
  }
  if (o.type === 'ellipse') {
    const rx = o.w / 2;
    const ry = o.h / 2;
    return ((p.x - o.x - rx) / rx) ** 2 + ((p.y - o.y - ry) / ry) ** 2 <= 1;
  }
  if (o.type === 'laser') {
    // Only the glowing border counts, so things inside the frame stay clickable.
    const band = o.thickness / 2 + LASER_TOLERANCE;
    if (o.shape === 'circle') return onRing(o, p, band);
    const outer = { x: o.x - band, y: o.y - band, w: o.w + band * 2, h: o.h + band * 2 };
    const inner = { x: o.x + band, y: o.y + band, w: o.w - band * 2, h: o.h - band * 2 };
    return inRect(p, outer) && !inRect(p, inner);
  }
  return inRect(p, o);
}

/** Topmost visible overlay under the point (the list's last item is in front). */
export function hitTest(list, p) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i].visible && hits(list[i], p)) return list[i].id;
  }
  return null;
}

export function handlesFor(o) {
  if (o.type === 'arrow') return [{ name: 'p1', x: o.x1, y: o.y1 }, { name: 'p2', x: o.x2, y: o.y2 }];
  return [
    { name: 'nw', x: o.x, y: o.y }, { name: 'ne', x: o.x + o.w, y: o.y },
    { name: 'sw', x: o.x, y: o.y + o.h }, { name: 'se', x: o.x + o.w, y: o.y + o.h },
  ];
}

export function hitHandle(o, p, radius) {
  return handlesFor(o).find((h) => Math.abs(h.x - p.x) <= radius && Math.abs(h.y - p.y) <= radius)?.name ?? null;
}

/** Resize by dragging one corner; the opposite corner stays put. Sides stay within min…max. */
export function resizeBox(box, handle, p, { keepRatio = false, min = 20, max = Infinity } = {}) {
  const west = handle.includes('w');
  const north = handle.includes('n');
  const anchorX = west ? box.x + box.w : box.x;
  const anchorY = north ? box.y + box.h : box.y;
  const limit = (v) => Math.min(max, Math.max(min, v));
  let w = limit(west ? anchorX - p.x : p.x - anchorX);
  let h = limit(north ? anchorY - p.y : p.y - anchorY);
  if (keepRatio) {
    const lo = min / Math.min(box.w, box.h);
    const hi = max / Math.max(box.w, box.h);
    const scale = Math.min(hi, Math.max(w / box.w, h / box.h, lo));
    w = box.w * scale;
    h = box.h * scale;
  }
  return { x: west ? anchorX - w : anchorX, y: north ? anchorY - h : anchorY, w, h };
}

export function moveBy(o, dx, dy) {
  if (o.type === 'arrow') return { ...o, x1: o.x1 + dx, y1: o.y1 + dy, x2: o.x2 + dx, y2: o.y2 + dy };
  return { ...o, x: o.x + dx, y: o.y + dy };
}

/** Pull an overlay back so at least `keepVisible` px of it stays on the canvas. */
export function clampOnCanvas(o, out, keepVisible = 40) {
  const b = bounds(o);
  const shift = (start, size, total) => {
    if (start > total - keepVisible) return total - keepVisible - start;
    if (start + size < keepVisible) return keepVisible - (start + size);
    return 0;
  };
  const dx = shift(b.x, b.w, out.w);
  const dy = shift(b.y, b.h, out.h);
  return dx || dy ? moveBy(o, dx, dy) : o;
}

function contain(rect, out) {
  const scale = Math.min(rect.width / out.w, rect.height / out.h);
  return {
    scale,
    left: rect.left + (rect.width - out.w * scale) / 2,
    top: rect.top + (rect.height - out.h * scale) / 2,
  };
}

/** Screen point → output pixels, for a canvas shown with object-fit: contain inside `rect`. */
export function toCanvasPoint(client, rect, out) {
  const { scale, left, top } = contain(rect, out);
  return { x: (client.x - left) / scale, y: (client.y - top) / scale };
}

/** Output pixels per screen pixel. */
export const canvasScale = (rect, out) => 1 / contain(rect, out).scale;
