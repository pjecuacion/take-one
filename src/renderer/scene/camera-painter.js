// Draws the camera layer: the fill around a bubble, the backdrop behind you, you, and the border.
import { createBackdrop, makeCanvas, sizedCanvas } from './backdrop.js';
import { createBubblePainter } from './bubble-painter.js';
import { bubbleBox } from './bubble.js';
import { cameraSourceRect } from './camera-fit.js';
import { drawCrop, frameSize, viewFraming } from './draw-crop.js';

/** filterFrame(frame) → the frame with the camera look applied (soft skin, face light, filter). */
export function createCameraPainter({ images, getMask, filterFrame = (frame) => frame }) {
  const backdrop = createBackdrop(images);
  const bubblePainter = createBubblePainter({ images });
  const personCanvas = makeCanvas();

  /** You without your room: the camera crop, kept only where the mask says "person". */
  function paintPerson(ctx, frame, crop, box, mirror, mask, src) {
    const p = sizedCanvas(personCanvas, box.w, box.h);
    const pctx = p.getContext('2d');
    pctx.globalCompositeOperation = 'source-over';
    pctx.clearRect(0, 0, p.width, p.height);
    drawCrop(pctx, frame, crop, 0, 0, p.width, p.height, mirror);
    const kx = mask.width / src.w; // the mask is a small copy of the whole camera picture
    const ky = mask.height / src.h;
    const maskCrop = { sx: crop.sx * kx, sy: crop.sy * ky, sw: crop.sw * kx, sh: crop.sh * ky };
    pctx.globalCompositeOperation = 'destination-in';
    pctx.imageSmoothingQuality = 'high';
    drawCrop(pctx, mask, maskCrop, 0, 0, p.width, p.height, mirror);
    pctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(p, box.x, box.y, box.w, box.h);
  }

  return function paintCamera(ctx, rawFrame, scene, timeMs) {
    const frame = filterFrame(rawFrame);
    const { out, background, bubble, mirror } = scene;
    const full = bubble.shape === 'full';
    const box = full ? { x: 0, y: 0, w: out.w, h: out.h } : bubbleBox(scene.place, out);
    const src = frameSize(frame);
    const crop = cameraSourceRect(src, box, viewFraming(scene.framing, mirror));
    const drawCamera = (c, x, y, w, h) => drawCrop(c, frame, crop, x, y, w, h, mirror);

    // In the screen modes the screen is what's around the bubble.
    if (!full && scene.source === 'camera') bubblePainter.paintAround(ctx, frame, scene, src);
    ctx.save();
    if (!full) bubblePainter.clip(ctx, box, bubble.shape);
    const mask = background.mode !== 'none' ? getMask() : null;
    if (mask) {
      backdrop(ctx, box, background, drawCamera);
      paintPerson(ctx, frame, crop, box, mirror, mask, src);
    } else {
      drawCamera(ctx, box.x, box.y, box.w, box.h);
    }
    ctx.restore();
    if (!full) bubblePainter.paintBorder(ctx, box, bubble, timeMs);
  };
}
