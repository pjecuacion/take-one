// Draws one output frame at a time (screen, camera, overlays) and turns them into a video track.
// Pace: in Camera mode each camera frame is drawn and sent as it arrives. With a screen, a steady
// 30 fps clock draws the newest screen and camera pictures, so a webcam that slows down in a dim
// room doesn't make the screen choppy. Neither depends on the window being drawn, so it keeps
// going when the window is hidden.
import { drawScene } from '../scene/draw-scene.js';

const IDLE_FPS = 15; // preview speed when nothing is being captured
const SCREEN_FPS = 30;

/** painters: { camera, overlay } — see drawScene. */
export function createCompositor(canvas, getScene, painters, { onFrameError } = {}) {
  const ctx = canvas.getContext('2d');
  const generator = new MediaStreamTrackGenerator({ kind: 'video' });
  const writer = generator.writable.getWriter();
  const frameHooks = new Set();
  const camera = { run: 0, reader: null, on: false, latest: null };
  const screen = { run: 0, reader: null, on: false, latest: null };
  let clock = null;
  let frames = 0;
  let reported = false;

  function render(timeMs) {
    const scene = getScene();
    const { out, scale } = scene;
    const width = Math.round(out.w * scale);
    const height = Math.round(out.h * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawScene(ctx, { camera: camera.latest, screen: screen.latest }, scene, painters, timeMs);
  }

  function emit(timestamp) {
    let out;
    try {
      out = new VideoFrame(canvas, { timestamp });
    } catch (err) {
      // Keep the preview alive and say so once, instead of silently stopping (BUG-001).
      if (!reported) onFrameError?.(err);
      reported = true;
      return;
    }
    writer.write(out).catch(() => out.close());
    frames += 1;
  }

  /** Keep only the newest frame of a source (the older one is closed). */
  function keep(slot, frame) {
    slot.latest?.close();
    slot.latest = frame;
  }

  function tick() {
    const now = performance.now();
    render(now);
    emit(Math.round(now * 1000));
  }

  /** A screen: the 30 fps clock. Only a camera: no clock, the camera sets the pace. Neither: idle preview. */
  function setClock() {
    clearInterval(clock);
    clock = null;
    if (screen.on) clock = setInterval(tick, 1000 / SCREEN_FPS);
    else if (!camera.on) clock = setInterval(() => render(performance.now()), 1000 / IDLE_FPS);
  }

  async function pump(track, slot, id, onFrame) {
    slot.reader = new MediaStreamTrackProcessor({ track }).readable.getReader();
    try {
      for (;;) {
        const { value: frame, done } = await slot.reader.read();
        if (done || id !== slot.run) {
          frame?.close();
          break;
        }
        onFrame(frame);
      }
    } catch {
      // the track ended or was replaced
    }
    if (id === slot.run) {
      // it ended by itself: forget its last picture and fall back to the clock
      slot.on = false;
      keep(slot, null);
      setClock();
    }
  }

  function onCameraFrame(frame) {
    keep(camera, frame);
    frameHooks.forEach((hook) => hook(frame));
    if (screen.on) return; // the 30 fps clock draws the newest camera picture
    render(frame.timestamp / 1000);
    emit(frame.timestamp);
    keep(camera, null); // Camera mode: done with it, so the camera gets its buffer back
  }

  function swap(slot, track, onFrame) {
    slot.run += 1;
    slot.reader?.cancel().catch(() => {});
    slot.reader = null;
    slot.on = Boolean(track);
    if (track) pump(track, slot, slot.run, onFrame);
    else keep(slot, null);
    setClock();
  }

  setClock();
  return {
    outputTrack: generator,
    setCamera: (track) => swap(camera, track, onCameraFrame),
    setScreen: (track) => swap(screen, track, (frame) => keep(screen, frame)),
    frameCount: () => frames,
    /** Called with every camera frame before drawing. Don't hold on to the frame: it's closed later. */
    onCameraFrame(hook) {
      frameHooks.add(hook);
      return () => frameHooks.delete(hook);
    },
  };
}
