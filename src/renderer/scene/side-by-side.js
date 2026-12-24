// Side by side: where the screen and the tall 9:16 camera go in the frame. Plain maths.
const MARGIN = 64;
const GAP = 56;
const CAMERA_HEIGHT = 0.8; // share of the frame's height
export const SIDE_RADIUS = 28; // round corners of both boxes

/** { screen, camera }: the space for the screen and the camera's box. side: where the camera is. */
export function sideBoxes(out, side) {
  const h = out.h * CAMERA_HEIGHT;
  const y = (out.h - h) / 2;
  const camW = (h * 9) / 16;
  const screenW = out.w - 2 * MARGIN - GAP - camW;
  const onLeft = side === 'left';
  return {
    screen: { x: onLeft ? MARGIN + camW + GAP : MARGIN, y, w: screenW, h },
    camera: { x: onLeft ? MARGIN : out.w - MARGIN - camW, y, w: camW, h },
  };
}

/** The biggest uncropped, centred copy of src ({ w, h }) that fits in a box. */
export function fitInside(src, box) {
  const scale = Math.min(box.w / src.w, box.h / src.h);
  const w = src.w * scale;
  const h = src.h * scale;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}
