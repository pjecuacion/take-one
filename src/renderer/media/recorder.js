// Records the composed video track + mic, sending a chunk to disk every second.
import { videoBitsPerSecond } from '../../shared/video-size.js';
import { KEYFRAME_INTERVAL_MS } from './formats.js';

const TIMESLICE_MS = 1000;
const AUDIO_BPS = 192_000;

/** The MediaRecorder settings for a take (the encoder warm-up uses the same ones). */
export const recorderOptions = (type, videoSize) => ({
  mimeType: type.mimeType,
  videoBitsPerSecond: videoBitsPerSecond(videoSize),
  audioBitsPerSecond: AUDIO_BPS,
  videoKeyFrameIntervalDuration: KEYFRAME_INTERVAL_MS,
});

/**
 * onWriteError: a chunk couldn't be written (disk full…).
 * onRecorderError: the recorder broke or stopped by itself mid-take.
 * voice: the voice clean-up the tidy-up does after Stop ('voice', 'loudness' or 'off').
 * videoSize: '1080p', '1440p' or '4k': how much data a second it gets.
 * switchSounds: the whooshes for the changes of layout (see switch-sounds.js).
 */
export function createRecorder({
  videoTrack, audioTrack, type, videoSize, api, folder, onWriteError, onRecorderError, voice = 'off', switchSounds = null,
}) {
  const stream = new MediaStream([videoTrack, audioTrack].filter(Boolean));
  const recorder = new MediaRecorder(stream, recorderOptions(type, videoSize));
  let id = null;
  let startedAt = 0;
  let stopping = false;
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

  function startRecorder() {
    return new Promise((resolve, reject) => {
      recorder.onstart = resolve;
      recorder.onerror = (e) => reject(e.error ?? new Error('The recorder failed to start.'));
      switchSounds?.begin(); // the file's time starts here, about 0.25 s before onstart (LESSON-016)
      recorder.start(TIMESLICE_MS);
    });
  }

  return {
    async start() {
      ({ id } = await api.begin(folder, type.ext));
      try {
        await startRecorder();
      } catch (err) {
        await api.abort(id).catch(() => {}); // close and remove the empty raw file
        throw err;
      }
      startedAt = performance.now();
      recorder.onerror = (e) => onRecorderError?.(e.error ?? new Error('The recorder stopped working.'));
      recorder.onstop = () => {
        if (!stopping) onRecorderError?.(new Error('The recorder stopped by itself.'));
      };
    },
    elapsedMs: () => (startedAt ? performance.now() - startedAt : 0),
    /** Stops, waits for the last chunk to reach disk, then tidies the file. */
    async stop() {
      stopping = true;
      const sounds = switchSounds?.end() ?? [];
      const elapsedSec = (performance.now() - startedAt) / 1000;
      if (recorder.state !== 'inactive') {
        await new Promise((resolve) => {
          recorder.onstop = resolve;
          recorder.stop();
        });
      }
      await chain;
      return api.finish(id, writeError ? null : elapsedSec, voice, sounds);
    },
  };
}
