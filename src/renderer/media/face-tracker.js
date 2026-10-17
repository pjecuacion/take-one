// Finds your face in camera frames a few times a second, with MediaPipe's BlazeFace model.
// Runs fully offline: the library and model are bundled with the app.
const VENDOR = new URL('../../vendor/mediapipe/', import.meta.url).href;
const MODEL = new URL('../../models/blaze_face_short_range.tflite', import.meta.url).href;
const DETECT_WIDTH = 320;

export async function createMediaPipeDetector() {
  const { FilesetResolver, FaceDetector } = await import(`${VENDOR}vision_bundle.mjs`);
  const fileset = await FilesetResolver.forVisionTasks(`${VENDOR}wasm`);
  const detector = await FaceDetector.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' },
    runningMode: 'VIDEO',
    minDetectionConfidence: 0.5,
  });
  return {
    detect: (image, timeMs) => detector.detectForVideo(image, timeMs).detections.map((d) => d.boundingBox),
  };
}

async function toSmallBitmap(frame) {
  const w = DETECT_WIDTH;
  const h = Math.round((w * frame.displayHeight) / frame.displayWidth);
  return createImageBitmap(frame, { resizeWidth: w, resizeHeight: h });
}

/** Biggest face as fractions of the picture: { cx, cy, size }. */
export function pickFace(boxes, w, h) {
  if (!boxes.length) return null;
  const b = boxes.reduce((big, x) => (x.width * x.height > big.width * big.height ? x : big));
  return { cx: (b.originX + b.width / 2) / w, cy: (b.originY + b.height / 2) / h, size: b.height / h };
}

/**
 * offer(frame) is called for every camera frame; every `every`-th one is checked for a face.
 * The frame is cloned, so the caller may close it straight away.
 */
export function createFaceTracker({ createDetector = createMediaPipeDetector, toImage = toSmallBitmap, every = 5, onUnavailable } = {}) {
  let detector = null;
  let busy = false;
  let failed = false;
  let count = 0;
  let latest = null;

  async function check(frame) {
    try {
      detector ??= await createDetector();
      const image = await toImage(frame);
      const boxes = detector.detect(image, performance.now());
      latest = pickFace(boxes, image.width, image.height) ?? latest; // no face: hold the last aim
      image.close?.();
    } catch (err) {
      failed = true;
      onUnavailable?.(err);
    } finally {
      frame.close?.();
      busy = false;
    }
  }

  return {
    offer(frame) {
      count += 1;
      if (failed || busy || count % every) return;
      busy = true;
      check(frame.clone ? frame.clone() : frame);
    },
    face: () => latest,
    reset() { latest = null; },
    available: () => !failed,
  };
}
