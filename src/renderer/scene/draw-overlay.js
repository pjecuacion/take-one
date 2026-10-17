// Draws one overlay of any type, with its opacity.
import { drawArrow, drawBox, drawEllipse, drawImage, drawStar, drawTriangle } from './draw-shapes.js';
import { drawLaser } from './draw-laser.js';
import { drawText } from './draw-text.js';

export function createOverlayDrawer(images) {
  const drawers = {
    text: drawText,
    box: drawBox,
    ellipse: drawEllipse,
    triangle: drawTriangle,
    star: drawStar,
    arrow: drawArrow,
    image: (ctx, o) => drawImage(ctx, o, images),
    laser: drawLaser,
  };
  return function drawOverlay(ctx, overlay, timeMs) {
    const draw = drawers[overlay.type];
    if (!draw) return;
    ctx.save();
    ctx.globalAlpha = overlay.opacity ?? 1;
    draw(ctx, overlay, timeMs);
    ctx.restore();
  };
}
