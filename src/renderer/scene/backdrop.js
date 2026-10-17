// What goes behind you when a background effect is on: blur, picture, colour or green screen.
export const GREEN_SCREEN = '#00ff00';

/** Crop of a picture that fills a box without stretching (like CSS object-fit: cover). */
export function coverRect(srcW, srcH, boxW, boxH) {
  const scale = Math.max(boxW / srcW, boxH / srcH);
  const sw = boxW / scale;
  const sh = boxH / scale;
  return { sx: (srcW - sw) / 2, sy: (srcH - sh) / 2, sw, sh };
}

/** Blur strength 0…1 → blur radius on the 1/8-size copy (1…12 px). */
export const blurPx = (strength) => 1 + 11 * Math.min(1, Math.max(0, strength));

function makeCanvas() {
  return document.createElement('canvas');
}

function sized(canvas, w, h) {
  const cw = Math.max(1, Math.round(w));
  const ch = Math.max(1, Math.round(h));
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  return canvas;
}

/**
 * drawCamera(ctx, x, y, w, h) draws the camera picture (already cropped and mirrored) into a box.
 * Pictures come from the image cache; a picture that isn't loaded yet shows dark grey.
 */
export function createBackdrop(images) {
  const small = makeCanvas();
  const soft = makeCanvas();

  function blurred(ctx, box, strength, drawCamera) {
    const s = sized(small, box.w / 8, box.h / 8);
    drawCamera(s.getContext('2d'), 0, 0, s.width, s.height);
    const b = sized(soft, s.width, s.height);
    const bctx = b.getContext('2d');
    bctx.clearRect(0, 0, b.width, b.height);
    bctx.filter = `blur(${blurPx(strength)}px)`;
    bctx.drawImage(s, 0, 0);
    bctx.filter = 'none';
    // Draw a little larger than the box so the blur's soft edges fall outside it.
    const grow = 0.08;
    ctx.drawImage(b, box.x - box.w * grow, box.y - box.h * grow, box.w * (1 + 2 * grow), box.h * (1 + 2 * grow));
  }

  function picture(ctx, box, src) {
    const img = images.get(src);
    if (!img) {
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(box.x, box.y, box.w, box.h);
      return;
    }
    const r = coverRect(img.naturalWidth, img.naturalHeight, box.w, box.h);
    ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, box.x, box.y, box.w, box.h);
  }

  return function paintBackdrop(ctx, box, look, drawCamera) {
    if (look.mode === 'blur') blurred(ctx, box, look.blur, drawCamera);
    else if (look.mode === 'picture') picture(ctx, box, look.picture);
    else {
      ctx.fillStyle = look.mode === 'green' ? GREEN_SCREEN : look.colour;
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }
  };
}

export { sized as sizedCanvas, makeCanvas };
