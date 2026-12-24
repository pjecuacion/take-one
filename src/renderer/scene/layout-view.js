// Where everything is in each layout of Screen + camera at 16:9: your camera's box, the screen's box
// (null when it isn't shown), and how much of the gap colour covers what's behind. The switches
// between layouts move from one of these to another.
import { bubbleBox, ROUNDED_RADIUS } from './bubble.js';
import { screenRect } from './screen-painter.js';
import { fitInside, SIDE_RADIUS, sideBoxes } from './side-by-side.js';

const WIDE = { w: 16, h: 9 }; // while no screen is chosen

/** 'camera' (just you), 'side' or 'bubble'; null where there are no layouts to switch between. */
export function layoutOf(scene) {
  if (scene.source !== 'screen+camera' || scene.format !== 'landscape') return null;
  return { full: 'camera', tall: 'side' }[scene.bubble.shape] ?? 'bubble';
}

/** Boxes are { x, y, w, h, r }, r being the round corner. border: 0…1, how much of it shows. */
export function layoutView(scene, screenSize) {
  const { out, layout, bubble, place } = scene;
  const src = screenSize ?? WIDE;
  const mode = layoutOf(scene);
  if (mode === 'camera') return { mode, camera: { x: 0, y: 0, ...out, r: 0 }, border: 0, screen: null, fill: 0 };
  if (mode === 'side') {
    const boxes = sideBoxes(out, layout.cameraSide);
    const screen = { ...fitInside(src, boxes.screen), r: SIDE_RADIUS, alpha: 1 };
    return { mode, camera: { ...boxes.camera, r: SIDE_RADIUS }, border: 1, screen, fill: 0 };
  }
  const box = bubbleBox(place, out);
  const r = box.w * (bubble.shape === 'circle' ? 0.5 : ROUNDED_RADIUS);
  return { mode, camera: { ...box, r }, border: 1, screen: { ...screenRect(src, out, scene.format), r: 0, alpha: 1 }, fill: 1 };
}
