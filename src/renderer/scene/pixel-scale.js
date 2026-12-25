// How many real pixels one step on the drawing grid is: 1 in 1080p, 2 in 4K (see video-size.js). Helper
// canvases and shadows don't follow the drawing's scale by themselves, so they ask here.
export function pixelScale(ctx) {
  const { a, b } = ctx.getTransform();
  return Math.hypot(a, b); // also right inside a turned shape
}
