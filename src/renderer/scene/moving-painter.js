// Draws one moment of a switch between two layouts: what's behind, the screen and your camera, each
// where the moving view puts it (see transition.js).
export function paintMoving(ctx, frames, scene, { layout, camera }, timeMs) {
  const { out, view, screenFill } = scene;
  layout.behind(ctx, scene, timeMs);
  if (view.fill > 0) { // the bubble layout has the gap colour behind the screen
    ctx.save();
    ctx.globalAlpha = view.fill;
    ctx.fillStyle = screenFill;
    ctx.fillRect(0, 0, out.w, out.h);
    ctx.restore();
  }
  const drawScreen = () => view.screen && layout.screen(ctx, frames.screen, view.screen, scene);
  const drawCamera = () => frames.camera && camera(ctx, frames.camera, scene, timeMs);
  const layers = view.screenOnTop ? [drawCamera, drawScreen] : [drawScreen, drawCamera];
  for (const draw of layers) draw();
}
