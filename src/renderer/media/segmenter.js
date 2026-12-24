// Live person cut-out: MediaPipe's selfie segmenter on a 256×144 copy of each camera frame.
// It runs synchronously before the frame is drawn, so the cut-out never lags behind the picture.
import { maskToAlpha, personMaskIndex } from '../scene/person-mask.js';
import { loadVision, modelUrl } from './mediapipe.js';

const W = 256;
const H = 144;

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function createSegmenter({ onUnavailable } = {}) {
  let segmenter = null;
  let loading = false;
  let failed = false;
  let hasMask = false;
  let previous = null;
  let spare = new Float32Array(W * H);
  const [input, inputCtx] = canvas2d(W, H);
  const [maskCanvas, maskCtx] = canvas2d(W, H);
  const image = maskCtx.createImageData(W, H);
  image.data.fill(255);

  async function load() {
    loading = true;
    try {
      const { vision, fileset } = await loadVision();
      segmenter = await vision.ImageSegmenter.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: modelUrl('selfie_segmenter_landscape.tflite'), delegate: 'CPU' },
        runningMode: 'VIDEO',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    } catch (err) {
      failed = true;
      onUnavailable?.(err);
    }
  }

  function useResult(result) {
    const masks = result.confidenceMasks;
    if (!masks?.length) return;
    const values = masks[personMaskIndex(masks.length)].getAsFloat32Array();
    const blended = maskToAlpha(values, previous, image.data, spare);
    spare = previous ?? new Float32Array(W * H);
    previous = blended;
    maskCtx.putImageData(image, 0, 0);
    hasMask = true;
  }

  return {
    /** Load the model now, so the first cut-out comes at once. */
    preload() { if (!segmenter && !loading) load(); },
    failed: () => failed,
    /** Call with each camera frame while a background effect is on. */
    process(frame) {
      if (failed) return;
      if (!segmenter) {
        if (!loading) load();
        return;
      }
      try {
        inputCtx.drawImage(frame, 0, 0, W, H);
        segmenter.segmentForVideo(input, performance.now(), useResult);
      } catch (err) {
        failed = true;
        onUnavailable?.(err);
      }
    },
    /** The latest mask (256×144, camera space), or null until the first one is ready. */
    mask: () => (hasMask ? maskCanvas : null),
    ready: () => hasMask,
    reset() {
      previous = null;
      hasMask = false;
    },
  };
}
