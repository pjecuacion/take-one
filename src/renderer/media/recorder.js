// Records the composed video track + mic, sending a chunk to disk every second.
import { KEYFRAME_INTERVAL_MS } from './formats.js';

const TIMESLICE_MS = 1000;
const VIDEO_BPS = 12_000_000;
const AUDIO_BPS = 192_000;

export function createRecorder({ videoTrack, audioTrack, type, api, folder, onWriteError }) {
  const stream = new MediaStream([videoTrack, audioTrack].filter(Boolean));
  const recorder = new MediaRecorder(stream, {
    mimeType: type.mimeType,
    videoBitsPerSecond: VIDEO_BPS,
    audioBitsPerSecond: AUDIO_BPS,
    videoKeyFrameIntervalDuration: KEYFRAME_INTERVAL_MS,
  });
  let id = null;
  let startedAt = 0;
  let writeError = null;
  let chain = Promise.resolve(); // appends run in order, one at a time

  recorder.ondataavailable = (event) => {
    if (!event.data.size) return;
    chain = chain
      .then(async () => {
        if (!writeError) await api.append(id, await event.data.arrayBuffer());
      })
      .catch((err) => {
        if (writeError) return;
        writeError = err;
        onWriteError?.(err);
      });
  };

  return {
    async start() {
      ({ id } = await api.begin(folder, type.ext));
      await new Promise((resolve, reject) => {
        recorder.onstart = resolve;
        recorder.onerror = (e) => reject(e.error ?? new Error('The recorder failed to start.'));
        recorder.start(TIMESLICE_MS);
      });
      startedAt = performance.now();
    },
    elapsedMs: () => (startedAt ? performance.now() - startedAt : 0),
    /** Stops, waits for the last chunk to reach disk, then tidies the file. */
    async stop() {
      const elapsedSec = (performance.now() - startedAt) / 1000;
      if (recorder.state !== 'inactive') {
        await new Promise((resolve) => {
          recorder.onstop = resolve;
          recorder.stop();
        });
      }
      await chain;
      return api.finish(id, writeError ? null : elapsedSec);
    },
  };
}
