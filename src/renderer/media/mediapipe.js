// Loads MediaPipe Tasks Vision once (bundled with the app, works offline). Shared by auto-frame
// and the person cut-out.
const VENDOR = new URL('../../vendor/mediapipe/', import.meta.url).href;
let loading = null;

export function loadVision() {
  loading ??= (async () => {
    const vision = await import(`${VENDOR}vision_bundle.mjs`);
    const fileset = await vision.FilesetResolver.forVisionTasks(`${VENDOR}wasm`);
    return { vision, fileset };
  })();
  return loading;
}

export const modelUrl = (name) => new URL(`../../models/${name}`, import.meta.url).href;
