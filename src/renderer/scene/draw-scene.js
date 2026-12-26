// Draws one output frame: the screen (in the screen modes), the camera, then the visible overlays and the ticker on top.
import { cameraSourceRect, OUTPUT_SIZES } from './camera-fit.js';
import { bubbleLayout } from './bubble-layout.js';
import { drawCrop, frameSize, viewFraming } from './draw-crop.js';
import { paintMoving } from './moving-painter.js';
import { paintScreen } from './screen-painter.js';
import { framingFor } from './camera-spot.js';
import { isScreenSource } from '../../shared/settings-source.js';
import { videoScale } from '../../shared/video-size.js';

/** Everything the drawing needs, taken from settings. `framing` can be overridden by auto-frame. */
export function sceneFromSettings(settings, framing = framingFor(settings)) {
  const { shape, place } = bubbleLayout(settings);
  return {
    out: OUTPUT_SIZES[settings.format],
    scale: videoScale(settings.videoSize), // the grid above, drawn this many times bigger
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
    ticker: settings.ticker,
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

/** The screen and the camera where the layout puts them. */
function paintSettled(ctx, frames, scene, { camera = paintPlainCamera, layout }, timeMs) {
  const { out, source = 'camera' } = scene;
  // Just you: the screen never shows, not even when the camera is gone.
  const onlyCamera = source === 'camera' || (source !== 'screen' && scene.bubble?.shape === 'full');
  if (scene.bubble?.shape === 'tall' && layout) layout.sideBySide(ctx, frames.screen, scene, timeMs);
  else if (!onlyCamera && isScreenSource(source)) paintScreen(ctx, frames.screen, scene);
  if (frames.camera && source !== 'screen') camera(ctx, frames.camera, scene, timeMs);
  else if (onlyCamera) drawNoCamera(ctx, out);
}

/**
 * frames = { camera, screen }; either may be null. Overlays always draw, so they can be placed.
 * In the screen modes the screen goes first and the camera (if any) is the bubble on top, or next
 * to it in side by side.
 * painters: { camera(ctx, frame, scene, timeMs), overlay(ctx, overlay, timeMs), layout (see
 * layout-painter.js), transition(ctx, scene, screenSize, timeMs) (see transition-clock.js),
 * zoom(timeMs): the zoom on the screen, or null (see screen-zoom.js),
 * ticker(ctx, scene, timeMs) (see ticker.js): last, so a change of layout never moves it }.
 * scene.preview: true while no take is on; then an empty ticker shows a sample.
 */
export function drawScene(ctx, frames, settled, painters = {}, timeMs = 0) {
  const { layout, transition = () => null, overlay = () => {}, zoom = () => null, ticker = () => {} } = painters;
  const scene = { ...settled, zoom: zoom(timeMs) };
  const { out } = scene;
  const change = transition(ctx, scene, frames.screen && frameSize(frames.screen), timeMs);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.w, out.h);
  if (change?.view) paintMoving(ctx, frames, { ...scene, view: change.view }, { layout, camera: painters.camera }, timeMs);
  else paintSettled(ctx, frames, scene, painters, timeMs);
  for (const o of scene.overlays) {
    if (o.visible) overlay(ctx, o, timeMs);
  }
  if (change?.picture) {
    ctx.save();
    ctx.globalAlpha = change.alpha;
    ctx.drawImage(change.picture, 0, 0, out.w, out.h);
    ctx.restore();
  }
  ticker(ctx, scene, timeMs);
}
