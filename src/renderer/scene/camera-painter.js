// Draws the camera layer: the fill around a bubble, the backdrop behind you, you, and the border.
import { createBackdrop, makeCanvas, sizedCanvas } from './backdrop.js';
import { createBubblePainter } from './bubble-painter.js';
import { cameraBox } from './bubble.js';
import { cameraSourceRect } from './camera-fit.js';
import { drawCrop, frameSize, viewFraming } from './draw-crop.js';
import { createCropGlide } from './crop-glide.js';
import { pixelScale } from './pixel-scale.js';

/** filterFrame(frame) → the frame with the camera look applied (soft skin, face light, filter). */
export function createCameraPainter({ images, getMask, filterFrame = (frame) => frame }) {
  const backdrop = createBackdrop(images);
  const bubblePainter = createBubblePainter({ images });
  const personCanvas = makeCanvas();
  const glideCrop = createCropGlide();

  /** You without your room: the camera crop, kept only where the mask says "person". */
  function paintPerson(ctx, frame, crop, box, mirror, mask, src) {
    const scale = pixelScale(ctx);
    const p = sizedCanvas(personCanvas, box.w * scale, box.h * scale);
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
    const { background, bubble, mirror, view } = scene;
    const full = bubble.shape === 'full' && !view;
    const home = cameraBox(scene);
    const box = view?.camera ?? home; // on the move between two layouts
    const src = frameSize(frame);
    const crop = glideCrop(cameraSourceRect(src, home, viewFraming(scene.framing, mirror)), home, box, src, view);
    const drawCamera = (c, x, y, w, h) => drawCrop(c, frame, crop, x, y, w, h, mirror);

    // In the screen modes the screen is what's around the bubble.
    if (!full && scene.source === 'camera') bubblePainter.paintAround(ctx, frame, scene, src);
    ctx.save();
    if (!full) bubblePainter.clip(ctx, box, view ? 'moving' : bubble.shape);
    const mask = background.mode !== 'none' ? getMask() : null;
    if (mask) {
      backdrop(ctx, box, background, drawCamera);
      paintPerson(ctx, frame, crop, box, mirror, mask, src);
    } else {
      drawCamera(ctx, box.x, box.y, box.w, box.h);
    }
    ctx.restore();
    if (view) bubblePainter.paintBorder(ctx, box, { ...bubble, shape: 'moving', borderWidth: bubble.borderWidth * view.border }, timeMs);
    else if (!full) bubblePainter.paintBorder(ctx, box, bubble, timeMs);
  };
}
