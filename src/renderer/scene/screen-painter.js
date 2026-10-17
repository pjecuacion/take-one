// The recorded screen: fitted inside the frame (never cropped), with a gap colour around it.
import { frameSize } from './draw-crop.js';

const UPPER = new Set(['portrait', 'feed']); // tall frames: screen up top, room for the face below

/** Contain-fit: centred, or at 25% of the spare height in tall frames. */
export function screenRect(src, out, format) {
  const scale = Math.min(out.w / src.w, out.h / src.h);
  const w = src.w * scale;
  const h = src.h * scale;
  const align = UPPER.has(format) ? 0.25 : 0.5;
  return { x: (out.w - w) / 2, y: (out.h - h) * align, w, h };
}

export function paintScreen(ctx, frame, scene) {
  const { out } = scene;
  ctx.fillStyle = scene.screenFill;
  ctx.fillRect(0, 0, out.w, out.h);
  if (!frame) {
    ctx.fillStyle = '#5b6270';
    ctx.font = `${Math.round(out.h / 26)}px "Segoe UI"`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Choose a screen or window to record', out.w / 2, out.h / 2);
    return;
  }
  const r = screenRect(frameSize(frame), out, scene.format);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(frame, r.x, r.y, r.w, r.h);
}
