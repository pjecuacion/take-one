// The AI voice model's own process (R72): Take One starts it for one file, so a crash in the
// graphics driver or the model can't take Take One down. It reads a 48 kHz WAV, runs Sidon and
// writes the result, telling the parent how far it has got.
//   node sidon-worker.js <in.wav> <out.wav> <model folder> <dml|cpu>
// Messages to the parent: { type: 'step', name } and { type: 'progress', fraction }, then
// { type: 'done', provider }. The parent stops a process that says nothing for too long (BUG-034).
// Any failure ends the process with a non-zero exit code and { type: 'error', message }.
import { ENHANCE_RATE } from '../../../shared/enhance-plan.js';
import { enhanceSound, loadSidon } from './sidon-model.js';
import { readWav, writeWav } from './wav.js';

/** Sends a message to Take One; resolves once it has gone (so exiting right after doesn't lose it). */
const send = (message) => new Promise((resolve) => (process.send ? process.send(message, () => resolve()) : resolve()));

async function main([input, output, modelDir, provider]) {
  const { samples, rate } = await readWav(input);
  if (rate !== ENHANCE_RATE) throw new Error(`expected ${ENHANCE_RATE} Hz sound, got ${rate} Hz`);
  const onStep = (name) => send({ type: 'step', name });
  const sessions = await loadSidon(modelDir, provider, onStep);
  onStep('working on the voice');
  let last = -1;
  const onProgress = (fraction) => {
    if (fraction - last < 0.01 && fraction < 1) return; // no more than about 100 messages
    last = fraction;
    send({ type: 'progress', fraction }); // not awaited: the work goes on meanwhile
  };
  const enhanced = await enhanceSound(samples, sessions, onProgress);
  await writeWav(output, enhanced, ENHANCE_RATE);
  await send({ type: 'done', provider });
}

main(process.argv.slice(2)).then(
  () => process.exit(0),
  async (err) => {
    await send({ type: 'error', message: err?.message ?? String(err) });
    process.exit(1);
  },
);
