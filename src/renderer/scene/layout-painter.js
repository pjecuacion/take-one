// What's behind the boxes (moving, picture or colour) and the screen in its box: for side by side,
// and while one layout moves to another. The camera painter draws your camera.
import { createBackdrop, makeCanvas, sizedCanvas } from './backdrop.js';
import { frameSize } from './draw-crop.js';
import { createPhase, drawMotion, motionScale } from './motion-background.js';
import { pixelScale } from './pixel-scale.js';
import { drawNoScreen, drawScreenPicture } from './screen-painter.js';
import { fitInside, SIDE_RADIUS, sideBoxes } from './side-by-side.js';

const PANEL = '#0f1115';

export function createLayoutPainter({ images }) {
  const backdrop = createBackdrop(images);
  const small = makeCanvas();
  const phase = createPhase();

  function behind(ctx, { out, layout }, timeMs) {
    if (layout.behind !== 'moving') {
      backdrop(ctx, { x: 0, y: 0, ...out }, { mode: layout.behind, picture: layout.picture, colour: layout.colour });
      return;
    }
    const scale = motionScale(layout.motion) * pixelScale(ctx);
    const s = sizedCanvas(small, out.w * scale, out.h * scale);
    drawMotion(s.getContext('2d'), { w: s.width, h: s.height }, layout, phase(timeMs, layout.speed));
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(s, 0, 0, out.w, out.h);
  }

  /** box: { x, y, w, h, r (round corner), alpha }. */
  function screen(ctx, frame, box, { out, zoom }) {
    ctx.save();
    ctx.globalAlpha = box.alpha;
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, box.r);
    ctx.clip();
    ctx.fillStyle = PANEL;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    if (frame) drawScreenPicture(ctx, frame, box, zoom);
    else drawNoScreen(ctx, box, out);
    ctx.restore();
  }

  function sideBySide(ctx, frame, scene, timeMs) {
    behind(ctx, scene, timeMs);
    const area = sideBoxes(scene.out, scene.layout.cameraSide).screen;
    const box = fitInside(frame ? frameSize(frame) : { w: 16, h: 9 }, area);
    screen(ctx, frame, { ...box, r: SIDE_RADIUS, alpha: 1 }, scene);
  }

  return { behind, screen, sideBySide };
}
