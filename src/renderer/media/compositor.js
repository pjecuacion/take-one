// Draws one output frame per camera frame (camera + overlays) and turns them into a video track.
// Paced by the camera, not the screen, so it keeps going when the window is hidden.
import { drawScene } from '../scene/draw-scene.js';

const IDLE_FPS = 15; // preview speed when there's no camera

/** painters: { camera, overlay } — see drawScene. */
export function createCompositor(canvas, getScene, painters, { onFrameError } = {}) {
  const ctx = canvas.getContext('2d');
  const generator = new MediaStreamTrackGenerator({ kind: 'video' });
  const writer = generator.writable.getWriter();
  const frameHooks = new Set();
  let run = 0;
  let reader = null;
  let idleTimer = null;
  let frames = 0;

  function render(frame, timeMs) {
    const scene = getScene();
    if (canvas.width !== scene.out.w || canvas.height !== scene.out.h) {
      canvas.width = scene.out.w;
      canvas.height = scene.out.h;
    }
    drawScene(ctx, { camera: frame, screen: null }, scene, painters, timeMs);
  }

  let reported = false;
  function emit(frame) {
    let out;
    try {
      out = new VideoFrame(canvas, { timestamp: frame.timestamp });
    } catch (err) {
      // Keep the preview alive and say so once, instead of silently stopping (BUG-001).
      if (!reported) onFrameError?.(err);
      reported = true;
      return;
    }
    writer.write(out).catch(() => out.close());
    frames += 1;
  }

  function idle() {
    clearInterval(idleTimer);
    idleTimer = setInterval(() => render(null, performance.now()), 1000 / IDLE_FPS);
  }

  async function pump(track, id) {
    reader = new MediaStreamTrackProcessor({ track }).readable.getReader();
    try {
      for (;;) {
        const { value: frame, done } = await reader.read();
        if (done || id !== run) {
          frame?.close();
          break;
        }
        try {
          frameHooks.forEach((hook) => hook(frame));
          render(frame, frame.timestamp / 1000);
          emit(frame);
        } finally {
          frame.close();
        }
      }
    } catch {
      // the track ended or was replaced
    }
    if (id === run) idle(); // camera gone: keep the preview alive for editing
  }

  function stopCurrent() {
    run += 1;
    clearInterval(idleTimer);
    reader?.cancel().catch(() => {});
    reader = null;
  }

  return {
    outputTrack: generator,
    start(track) {
      stopCurrent();
      if (track) pump(track, run);
      else idle();
    },
    stop: stopCurrent,
    frameCount: () => frames,
    /** Called with every camera frame before drawing (the frame is closed right after). */
    onCameraFrame(hook) {
      frameHooks.add(hook);
      return () => frameHooks.delete(hook);
    },
  };
}
