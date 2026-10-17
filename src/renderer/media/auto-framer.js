// Keeps the auto-frame aim following your face, and gives the scene its framing.
import { autoZoom, panForFace, panScale } from '../scene/auto-frame.js';
import { bubbleLayout } from '../scene/bubble-layout.js';
import { OUTPUT_SIZES } from '../scene/camera-fit.js';
import { FOLLOW_STYLES, followStep, startFollow } from '../scene/follow.js';

/** The shape the camera picture is cropped to: the frame, or the square bubble (BUG-016). */
const isFull = (s) => bubbleLayout(s).shape === 'full';
const cropShape = (s) => (isFull(s) ? OUTPUT_SIZES[s.format] : { w: 1, h: 1 });
const zoomFor = (s) => autoZoom(s.framing.zoom, isFull(s) ? s.format : 'square');

export function createAutoFramer(tracker) {
  let follow = startFollow(); // camera space
  let lastMs = null;

  return {
    /** Call with every camera frame. */
    onFrame(frame, settings) {
      if (!settings.autoFrame) {
        lastMs = null;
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
      const shape = cropShape(settings);
      const zoom = zoomFor(settings);
      const style = FOLLOW_STYLES[settings.autoFrameFollow] ?? FOLLOW_STYLES.calm;
      follow = followStep(follow, panForFace(face, src, shape, zoom), panScale(src, shape, zoom), dtSec, style);
    },
    /** The framing the scene should use (what the viewer sees; mirrored pans flip). */
    framing(settings) {
      if (!settings.autoFrame) return settings.framing;
      const { panX, panY } = follow.pan;
      return { zoom: zoomFor(settings), panX: settings.mirror ? -panX : panX, panY };
    },
    following: () => Boolean(tracker.face()),
  };
}
