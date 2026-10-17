// Which part of the camera picture fills the output frame (cover-fit, zoom and pan).

export const OUTPUT_SIZES = {
  landscape: { w: 1920, h: 1080 }, // 16:9
  portrait: { w: 1080, h: 1920 }, // 9:16
  square: { w: 1080, h: 1080 }, // 1:1
  feed: { w: 1080, h: 1350 }, // 4:5
};

const clamp = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);

/**
 * Crop rectangle in camera pixels. The crop always has the output's shape, so the camera fills
 * the frame with no black bars. zoom 1–3 shrinks the crop; pan -1…1 slides it to the edges.
 */
export function cameraSourceRect(src, out, framing) {
  const zoom = clamp(framing.zoom, 1, 3, 1);
  const panX = clamp(framing.panX, -1, 1, 0);
  const panY = clamp(framing.panY, -1, 1, 0);
  let cropW = src.w;
  let cropH = (src.w * out.h) / out.w;
  if (cropH > src.h) {
    cropH = src.h;
    cropW = (src.h * out.w) / out.h;
  }
  const sw = cropW / zoom;
  const sh = cropH / zoom;
  const slackX = src.w - sw;
  const slackY = src.h - sh;
  return { sx: slackX / 2 + (panX * slackX) / 2, sy: slackY / 2 + (panY * slackY) / 2, sw, sh };
}
