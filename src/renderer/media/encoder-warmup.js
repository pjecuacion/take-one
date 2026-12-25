// Chromium's video encoder takes about a second to start the first time in each app session, and
// throws away the frames that arrive meanwhile: a short freeze early in the first take (BUG-031).
// Recording into nothing as soon as frames flow takes that hit at startup instead.
import { recorderOptions } from './recorder.js';

const GIVE_UP_MS = 60_000; // e.g. Screen only with nothing chosen yet: no frames to warm up with

/**
 * Returns { warm(), stop() }. warm(): true once the encoder has produced video (or there was nothing to do).
 * Call it again when the video size changes: the encoder starts over for a new size.
 */
export function warmUpEncoder(track, type, videoSize) {
  let warm = false;
  let stop = () => {};
  try {
    const recorder = new MediaRecorder(new MediaStream([track]), recorderOptions(type, videoSize));
    let giveUp = null;
    stop = () => {
      clearTimeout(giveUp);
      if (recorder.state !== 'inactive') recorder.stop();
    };
    recorder.ondataavailable = (event) => {
      if (!event.data.size) return; // thrown away: only the first real data matters
      warm = true;
      stop();
    };
    recorder.start(250);
    giveUp = setTimeout(stop, GIVE_UP_MS);
  } catch {
    warm = true; // nothing to warm up; the first take just starts a little slower
  }
  return { warm: () => warm, stop };
}
