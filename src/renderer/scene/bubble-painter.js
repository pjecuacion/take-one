// The camera bubble's extras: the fill around it, its round or rounded clip, and its border.
import { createBackdrop } from './backdrop.js';
import { cornerRadius } from './bubble.js';
import { cameraSourceRect } from './camera-fit.js';
import { drawCrop, viewFraming } from './draw-crop.js';
import { drawLaser } from './draw-laser.js';

export function shapePath(ctx, box, shape) {
  ctx.beginPath();
  if (shape === 'circle') ctx.ellipse(box.x + box.w / 2, box.y + box.h / 2, box.w / 2, box.h / 2, 0, 0, Math.PI * 2);
  else ctx.roundRect(box.x, box.y, box.w, box.h, cornerRadius(box, shape));
}

function aroundLook(bubble) {
  if (bubble.around === 'blur') return { mode: 'blur', blur: 0.8 };
  if (bubble.around === 'picture') return { mode: 'picture', picture: bubble.aroundPicture };
  return { mode: 'colour', colour: bubble.aroundColour };
}

export function createBubblePainter({ images }) {
  const backdrop = createBackdrop(images);

  return {
    /** Fill the whole frame behind the bubble: a colour, a picture or a blurred camera. */
    paintAround(ctx, frame, scene, src) {
      const { out, mirror } = scene;
      const crop = cameraSourceRect(src, out, viewFraming(scene.framing, mirror));
      const drawCamera = (c, x, y, w, h) => drawCrop(c, frame, crop, x, y, w, h, mirror);
      backdrop(ctx, { x: 0, y: 0, w: out.w, h: out.h }, aroundLook(scene.bubble), drawCamera);
    },
    clip(ctx, box, shape) {
      shapePath(ctx, box, shape);
      ctx.clip();
    },
    paintBorder(ctx, box, bubble, timeMs) {
      if (bubble.border === 'line') {
        shapePath(ctx, box, bubble.shape);
        ctx.lineWidth = bubble.borderWidth;
        ctx.strokeStyle = bubble.borderColour;
        ctx.stroke();
      } else if (bubble.border === 'laser') {
        drawLaser(ctx, {
          ...box,
          shape: bubble.shape === 'circle' ? 'circle' : 'rect',
          radius: cornerRadius(box, bubble.shape),
          thickness: bubble.borderWidth,
          style: bubble.laserStyle,
          color: bubble.borderColour,
          glow: 1,
          speed: 1,
        }, timeMs);
      }
    },
  };
}
