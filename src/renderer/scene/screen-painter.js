// The recorded screen: fitted inside the frame (never cropped), with a gap colour around it.
import { frameSize } from './draw-crop.js';
import { screenPart } from './screen-zoom.js';

const UPPER = new Set(['portrait', 'feed']); // tall frames: screen up top, room for the face below

/** Contain-fit: centred, or at 25% of the spare height in tall frames. */
export function screenRect(src, out, format) {
  const scale = Math.min(out.w / src.w, out.h / src.h);
  const w = src.w * scale;
  const h = src.h * scale;
  const align = UPPER.has(format) ? 0.25 : 0.5;
  return { x: (out.w - w) / 2, y: (out.h - h) * align, w, h };
}

/** The hint shown in a box ({ x, y, w, h }) while no screen is chosen. */
export function drawNoScreen(ctx, box, out) {
  ctx.fillStyle = '#5b6270';
  ctx.font = `${Math.round(out.h / 26)}px "Segoe UI"`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Choose a screen or window to record', box.x + box.w / 2, box.y + box.h / 2);
}

/** The screen picture, or the zoomed part of it, in a box. zoom: see screen-zoom.js; null is all of it. */
export function drawScreenPicture(ctx, frame, box, zoom) {
  const { sx, sy, sw, sh } = screenPart(frameSize(frame), zoom);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(frame, sx, sy, sw, sh, box.x, box.y, box.w, box.h);
}

export function paintScreen(ctx, frame, scene) {
  const { out } = scene;
  ctx.fillStyle = scene.screenFill;
  ctx.fillRect(0, 0, out.w, out.h);
  if (!frame) {
    drawNoScreen(ctx, { x: 0, y: 0, w: out.w, h: out.h }, out);
    return;
  }
  drawScreenPicture(ctx, frame, screenRect(frameSize(frame), out, scene.format), scene.zoom);
}
