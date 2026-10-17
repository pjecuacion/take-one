// Draws one output frame: the camera picture, then the visible overlays on top.
import { cameraSourceRect, OUTPUT_SIZES } from './camera-fit.js';

/** Everything the drawing needs, taken from settings. `framing` can be overridden by auto-frame. */
export function sceneFromSettings(settings, framing = settings.framing) {
  return {
    out: OUTPUT_SIZES[settings.format],
    framing,
    mirror: settings.mirror,
    overlays: settings.overlays[settings.format],
  };
}

function frameSize(frame) {
  return {
    w: frame.displayWidth ?? frame.videoWidth ?? frame.width,
    h: frame.displayHeight ?? frame.videoHeight ?? frame.height,
  };
}

function drawCamera(ctx, frame, { out, framing, mirror }) {
  // Framing is what the viewer sees, so a mirrored picture pans the other way in camera pixels.
  const view = mirror ? { ...framing, panX: -(framing.panX ?? 0) } : framing;
  const r = cameraSourceRect(frameSize(frame), out, view);
  ctx.save();
  if (mirror) {
    ctx.translate(out.w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(frame, r.sx, r.sy, r.sw, r.sh, 0, 0, out.w, out.h);
  ctx.restore();
}

function drawNoCamera(ctx, out) {
  ctx.fillStyle = '#5b6270';
  ctx.font = `${Math.round(out.h / 24)}px "Segoe UI"`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('No camera picture', out.w / 2, out.h / 2);
}

/** `frame` may be null (no camera yet); overlays still draw so they can be placed. */
export function drawScene(ctx, frame, scene, drawOverlay = () => {}, timeMs = 0) {
  const { out } = scene;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.w, out.h);
  if (frame) drawCamera(ctx, frame, scene);
  else drawNoCamera(ctx, out);
  for (const overlay of scene.overlays) {
    if (overlay.visible) drawOverlay(ctx, overlay, timeMs);
  }
}
