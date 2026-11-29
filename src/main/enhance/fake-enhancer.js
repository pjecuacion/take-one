// A stand-in for the AI voice model in tests (TAKEONE_FAKE_ENHANCER=1, R72): the same prepare/run
// shape, but it only runs the sound through a plain filter. So the window and the file steps can
// be tested on any machine, without the model or the internet.
import { runFfmpeg } from '../ffmpeg.js';

export function createFakeEnhancer() {
  return {
    async prepare({ onProgress = () => {} } = {}) {
      onProgress(1);
      return null;
    },
    async run(inWav, outWav, { onProgress = () => {}, signal } = {}) {
      const args = ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', '-i', inWav, '-af', 'highpass=f=100', '-c:a', 'pcm_f32le', outWav];
      const { code, stderr } = await runFfmpeg(args, { signal });
      if (code !== 0) throw new Error(`the stand-in model failed: ${stderr.trim()}`);
      onProgress(1);
    },
  };
}
