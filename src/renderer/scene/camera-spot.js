// Which part of your camera shows. Side by side and the bubble each have their own spot and zoom,
// so changing one leaves the others put. Until you choose one it follows the Picture sliders. Plain maths.
import { bubbleLayout } from './bubble-layout.js';
import { panScale } from './auto-frame.js';

const clampPan = (v) => Math.min(1, Math.max(-1, v));
const HOMES = { tall: 'layout', circle: 'bubble', rounded: 'bubble' };

/** The settings field whose `spot` counts now: 'layout' (Side by side), 'bubble', or null. */
export const spotHome = (settings) => HOMES[bubbleLayout(settings).shape] ?? null;

/** The zoom and position in use now, without auto-frame. */
export function framingFor(settings) {
  const spot = settings[spotHome(settings)]?.spot;
  return spot ? { zoom: spot.zoom, panX: spot.x, panY: spot.y } : settings.framing;
}

/** The settings with a new zoom or position ({ zoom, panX, panY }, any of them), for the layout you're in. */
export function withPosition(settings, changes) {
  const home = spotHome(settings);
  if (!home) return { ...settings, framing: { ...settings.framing, ...changes } };
  const { zoom, panX, panY } = { ...framingFor(settings), ...changes };
  return { ...settings, [home]: { ...settings[home], spot: { x: panX, y: panY, zoom } } };
}

/** The position after dragging the picture by (dx, dy): it follows the mouse and stops at the edge. */
export function dragPosition(from, { dx, dy }, { src, box }) {
  const room = panScale(src, box, from.zoom); // how much of the box one unit of position moves
  const move = (pan, share, unit) => (unit > 0.001 ? clampPan(pan - share / unit) : pan);
  return { panX: move(from.panX, dx / box.w, room.x), panY: move(from.panY, dy / box.h, room.y) };
}
