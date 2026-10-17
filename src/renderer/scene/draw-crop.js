// Draw a cropped part of a picture (camera frame, mask…) into a box, flipped when mirrored.

export function drawCrop(ctx, src, crop, x, y, w, h, mirror) {
  ctx.save();
  if (mirror) {
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(src, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, w, h);
  } else {
    ctx.drawImage(src, crop.sx, crop.sy, crop.sw, crop.sh, x, y, w, h);
  }
  ctx.restore();
}

export const frameSize = (frame) => ({
  w: frame.displayWidth ?? frame.videoWidth ?? frame.width,
  h: frame.displayHeight ?? frame.videoHeight ?? frame.height,
});

/** Framing is what the viewer sees, so a mirrored picture pans the other way in camera pixels. */
export const viewFraming = (framing, mirror) => (mirror ? { ...framing, panX: -(framing.panX ?? 0) } : framing);
