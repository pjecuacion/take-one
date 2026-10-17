// Auto-frame maths: where to aim the camera crop so your face sits nicely in the picture.
import { cameraSourceRect } from './camera-fit.js';

export const AUTO_MIN_ZOOM = 1.3; // landscape needs a little zoom so there's room to follow you
export const FACE_HEIGHT = 0.4; // face centre sits 40% down the picture (room above the head)

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function autoZoom(zoom, format) {
  return format === 'landscape' ? Math.max(zoom, AUTO_MIN_ZOOM) : zoom;
}

/**
 * Pan (in camera space, -1…1) that puts the face where we want it.
 * face: { cx, cy } as fractions of the camera picture.
 */
export function panForFace(face, src, out, zoom) {
  const { sw, sh } = cameraSourceRect(src, out, { zoom, panX: 0, panY: 0 });
  const slackX = src.w - sw;
  const slackY = src.h - sh;
  const sx = face.cx * src.w - sw / 2;
  const sy = face.cy * src.h - sh * FACE_HEIGHT;
  return {
    panX: slackX > 0 ? clamp((sx - slackX / 2) / (slackX / 2), -1, 1) : 0,
    panY: slackY > 0 ? clamp((sy - slackY / 2) / (slackY / 2), -1, 1) : 0,
  };
}

/**
 * How much of the shown picture one unit of pan moves, on each axis. Pan units mean different
 * things per shape (in 9:16 one unit is wider than the whole picture), so the follow zones use this.
 */
export function panScale(src, out, zoom) {
  const { sw, sh } = cameraSourceRect(src, out, { zoom, panX: 0, panY: 0 });
  return { x: (src.w - sw) / 2 / sw, y: (src.h - sh) / 2 / sh };
}
