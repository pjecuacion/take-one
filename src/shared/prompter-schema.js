// Teleprompter settings and window size: defaults and repair.
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const clamp = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);

export function normalizePrompter(raw) {
  const p = isObject(raw) ? raw : {};
  return {
    script: typeof p.script === 'string' ? p.script : '',
    speed: clamp(p.speed, 1, 10, 3),
    fontSize: clamp(p.fontSize, 24, 120, 48),
    mirror: typeof p.mirror === 'boolean' ? p.mirror : false,
    opacity: clamp(p.opacity, 0.4, 1, 0.92),
  };
}

/** Window position and size; x/y are left out when unknown (the window then picks a spot). */
export function normalizeBounds(raw) {
  const b = isObject(raw) ? raw : {};
  const bounds = { width: clamp(b.width, 320, 2400, 680), height: clamp(b.height, 140, 1400, 240) };
  if (Number.isFinite(b.x) && Number.isFinite(b.y)) Object.assign(bounds, { x: Math.round(b.x), y: Math.round(b.y) });
  return bounds;
}
