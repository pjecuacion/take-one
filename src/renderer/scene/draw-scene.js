// Draws one output frame: the screen (in the screen modes), the camera, then the visible overlays on top.
import { cameraSourceRect, OUTPUT_SIZES } from './camera-fit.js';
import { bubbleLayout } from './bubble-layout.js';
import { drawCrop, frameSize, viewFraming } from './draw-crop.js';
import { paintScreen } from './screen-painter.js';
import { isScreenSource } from '../../shared/settings-source.js';

/** Everything the drawing needs, taken from settings. `framing` can be overridden by auto-frame. */
export function sceneFromSettings(settings, framing = settings.framing) {
  const { shape, place } = bubbleLayout(settings);
  return {
    out: OUTPUT_SIZES[settings.format],
    format: settings.format,
    source: settings.source,
    screenFill: settings.screen.fill,
    framing,
    mirror: settings.mirror,
    overlays: settings.overlays[settings.format],
    background: settings.background,
    bubble: { ...settings.bubble, shape },
    place,
    layout: settings.layout,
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
 * frames = { camera, screen }; either may be null. Overlays always draw, so they can be placed.
 * In the screen modes the screen goes first and the camera (if any) is the bubble on top, or next
 * to it in side by side.
 * painters: { camera(ctx, frame, scene, timeMs), sideBySide(ctx, screenFrame, scene, timeMs),
 * overlay(ctx, overlay, timeMs) }.
 */
export function drawScene(ctx, frames, scene, painters = {}, timeMs = 0) {
  const { camera = paintPlainCamera, sideBySide = paintScreen, overlay = () => {} } = painters;
  const { out, source = 'camera' } = scene;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.w, out.h);
  if (scene.bubble?.shape === 'tall') sideBySide(ctx, frames.screen, scene, timeMs);
  else if (isScreenSource(source)) paintScreen(ctx, frames.screen, scene);
  if (frames.camera && source !== 'screen') camera(ctx, frames.camera, scene, timeMs);
  else if (source === 'camera') drawNoCamera(ctx, out);
  for (const o of scene.overlays) {
    if (o.visible) overlay(ctx, o, timeMs);
  }
}
