// Draws one output frame: the camera layer, then the visible overlays on top.
import { cameraSourceRect, OUTPUT_SIZES } from './camera-fit.js';
import { drawCrop, frameSize, viewFraming } from './draw-crop.js';

/** Everything the drawing needs, taken from settings. `framing` can be overridden by auto-frame. */
export function sceneFromSettings(settings, framing = settings.framing) {
  return {
    out: OUTPUT_SIZES[settings.format],
    framing,
    mirror: settings.mirror,
    overlays: settings.overlays[settings.format],
    background: settings.background,
    bubble: settings.bubble,
    place: settings.bubblePlace[settings.format],
  };
}

/** The plain camera filling the frame (used when no camera painter is given). */
export function paintPlainCamera(ctx, frame, { out, framing, mirror }) {
  const crop = cameraSourceRect(frameSize(frame), out, viewFraming(framing, mirror));
  drawCrop(ctx, frame, crop, 0, 0, out.w, out.h, mirror);
}

function drawNoCamera(ctx, out) {
  ctx.fillStyle = '#5b6270';
  ctx.font = `${Math.round(out.h / 24)}px "Segoe UI"`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('No camera picture', out.w / 2, out.h / 2);
}

/**
 * `frame` may be null (no camera yet); overlays still draw so they can be placed.
 * painters: { camera(ctx, frame, scene, timeMs), overlay(ctx, overlay, timeMs) }.
 */
export function drawScene(ctx, frame, scene, painters = {}, timeMs = 0) {
  const { camera = paintPlainCamera, overlay = () => {} } = painters;
  const { out } = scene;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.w, out.h);
  if (frame) camera(ctx, frame, scene, timeMs);
  else drawNoCamera(ctx, out);
  for (const o of scene.overlays) {
    if (o.visible) overlay(ctx, o, timeMs);
  }
}
