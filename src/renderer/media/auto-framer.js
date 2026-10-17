// Keeps the auto-frame aim gliding toward your face, and gives the scene its framing.
import { autoZoom, panForFace, smoothToward } from '../scene/auto-frame.js';
import { bubbleLayout } from '../scene/bubble-layout.js';
import { OUTPUT_SIZES } from '../scene/camera-fit.js';

/** The shape the camera picture is cropped to: the frame, or the square bubble (BUG-016). */
const isFull = (s) => bubbleLayout(s).shape === 'full';
const cropShape = (s) => (isFull(s) ? OUTPUT_SIZES[s.format] : { w: 1, h: 1 });
const zoomFor = (s) => autoZoom(s.framing.zoom, isFull(s) ? s.format : 'square');

export function createAutoFramer(tracker) {
  let pan = { panX: 0, panY: 0 }; // camera space
  let lastMs = null;

  return {
    /** Call with every camera frame. */
    onFrame(frame, settings) {
      if (!settings.autoFrame) {
        lastMs = null;
        return;
      }
      tracker.offer(frame);
      const nowMs = frame.timestamp / 1000;
      const dt = lastMs === null ? 0 : nowMs - lastMs;
      lastMs = nowMs;
      const face = tracker.face();
      if (!face) return;
      const src = { w: frame.displayWidth, h: frame.displayHeight };
      const target = panForFace(face, src, cropShape(settings), zoomFor(settings));
      pan = { panX: smoothToward(pan.panX, target.panX, dt), panY: smoothToward(pan.panY, target.panY, dt) };
    },
    /** The framing the scene should use (what the viewer sees; mirrored pans flip). */
    framing(settings) {
      if (!settings.autoFrame) return settings.framing;
      return {
        zoom: zoomFor(settings),
        panX: settings.mirror ? -pan.panX : pan.panX,
        panY: pan.panY,
      };
    },
    following: () => Boolean(tracker.face()),
  };
}
