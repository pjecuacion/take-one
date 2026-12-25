// Keeps the auto-frame aim following your face, and gives the scene its framing.
import { autoZoom, panForFace, panScale } from '../scene/auto-frame.js';
import { bubbleLayout } from '../scene/bubble-layout.js';
import { OUTPUT_SIZES } from '../scene/camera-fit.js';
import { FOLLOW_STYLES, followStep, startFollow } from '../scene/follow.js';
import { framingFor } from '../scene/camera-spot.js';

/** What the camera picture is cropped to: the frame, the tall box or the square bubble (BUG-016). */
function cropFormat(s) {
  const { shape } = bubbleLayout(s);
  if (shape === 'full') return s.format;
  return shape === 'tall' ? 'portrait' : 'square';
}
const zoomFor = (s) => autoZoom(framingFor(s).zoom, cropFormat(s));

export function createAutoFramer(tracker) {
  let follow = startFollow(); // camera space
  let lastMs = null;
  let lastFormat = null;
  let lastSrc = null;

  /** The aim in the shape these settings use now, before the next camera frame has arrived. */
  function currentPan(settings) {
    const format = cropFormat(settings);
    const face = tracker.face();
    if (!lastFormat || format === lastFormat || !face) return follow.pan;
    return panForFace(face, lastSrc, OUTPUT_SIZES[format], zoomFor(settings));
  }

  return {
    /** Call with every camera frame. */
    onFrame(frame, settings) {
      if (!settings.autoFrame) {
        lastMs = null;
        lastFormat = null;
        follow = startFollow(); // next time it starts by centring the face
        return;
      }
      tracker.offer(frame);
      const nowMs = frame.timestamp / 1000;
      const dtSec = lastMs === null ? 0 : (nowMs - lastMs) / 1000;
      lastMs = nowMs;
      const face = tracker.face();
      if (!face) return;
      const src = { w: frame.displayWidth, h: frame.displayHeight };
      lastSrc = src;
      const format = cropFormat(settings);
      const shape = OUTPUT_SIZES[format];
      const zoom = zoomFor(settings);
      // Pan units differ per shape, so an old aim is wrong in a new one: aim at once, already
      // settled. A switch between layouts then glides from the old picture to this one.
      if (lastFormat && lastFormat !== format) follow = { ...startFollow(), pan: currentPan(settings), moving: false };
      lastFormat = format;
      const style = FOLLOW_STYLES[settings.autoFrameFollow] ?? FOLLOW_STYLES.calm;
      follow = followStep(follow, panForFace(face, src, shape, zoom), panScale(src, shape, zoom), dtSec, style);
    },
    /** The framing the scene should use (what the viewer sees; mirrored pans flip). */
    framing(settings) {
      if (!settings.autoFrame) return framingFor(settings);
      const { panX, panY } = currentPan(settings);
      return { zoom: zoomFor(settings), panX: settings.mirror ? -panX : panX, panY };
    },
    following: () => Boolean(tracker.face()),
  };
}
