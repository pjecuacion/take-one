// Which part of your camera shows in Side by side: its own spot, so Just you and Bubble stay put.
// Until you choose one it follows the Picture sliders. Plain maths.
import { isSideBySide } from '../../shared/settings-layout.js';
import { panScale } from './auto-frame.js';

const clampPan = (v) => Math.min(1, Math.max(-1, v));

/** The zoom and position in use now, without auto-frame. */
export function framingFor(settings) {
  const spot = isSideBySide(settings) ? settings.layout.spot : null;
  return spot ? { ...settings.framing, panX: spot.x, panY: spot.y } : settings.framing;
}

/** The settings with a new position ({ panX, panY }, either or both), for the layout you're in. */
export function withPosition(settings, changes) {
  if (!isSideBySide(settings)) return { ...settings, framing: { ...settings.framing, ...changes } };
  const { panX, panY } = { ...framingFor(settings), ...changes };
  return { ...settings, layout: { ...settings.layout, spot: { x: panX, y: panY } } };
}

/** The position after dragging the picture by (dx, dy): it follows the mouse and stops at the edge. */
export function dragPosition(from, { dx, dy }, { src, box }) {
  const room = panScale(src, box, from.zoom); // how much of the box one unit of position moves
  const move = (pan, share, unit) => (unit > 0.001 ? clampPan(pan - share / unit) : pan);
  return { panX: move(from.panX, dx / box.w, room.x), panY: move(from.panY, dy / box.h, room.y) };
}
