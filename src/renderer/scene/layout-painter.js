// Side by side: what's behind (moving, picture or colour), then the screen in its box. The camera
// painter draws the tall camera afterwards.
import { createBackdrop, makeCanvas, sizedCanvas } from './backdrop.js';
import { frameSize } from './draw-crop.js';
import { createPhase, drawMotion } from './motion-background.js';
import { drawNoScreen } from './screen-painter.js';
import { fitInside, SIDE_RADIUS, sideBoxes } from './side-by-side.js';

const PANEL = '#0f1115';
const SMALL = 0.5; // moving backgrounds are drawn at half size and scaled up: soft and cheap

export function createLayoutPainter({ images }) {
  const backdrop = createBackdrop(images);
  const small = makeCanvas();
  const phase = createPhase();

  function paintBehind(ctx, out, layout, timeMs) {
    if (layout.behind !== 'moving') {
      backdrop(ctx, { x: 0, y: 0, ...out }, { mode: layout.behind, picture: layout.picture, colour: layout.colour });
      return;
    }
    const s = sizedCanvas(small, out.w * SMALL, out.h * SMALL);
    drawMotion(s.getContext('2d'), { w: s.width, h: s.height }, layout, phase(timeMs, layout.speed));
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(s, 0, 0, out.w, out.h);
  }

  return function paintSideBySide(ctx, frame, scene, timeMs) {
    const { out, layout } = scene;
    paintBehind(ctx, out, layout, timeMs);
    const area = sideBoxes(out, layout.cameraSide).screen;
    const box = fitInside(frame ? frameSize(frame) : { w: 16, h: 9 }, area);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, SIDE_RADIUS);
    ctx.clip();
    ctx.fillStyle = PANEL;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.imageSmoothingQuality = 'high';
    if (frame) ctx.drawImage(frame, box.x, box.y, box.w, box.h);
    else drawNoScreen(ctx, box, out);
    ctx.restore();
  };
}
