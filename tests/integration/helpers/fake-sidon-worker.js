// A stand-in for worker/sidon-worker.js in tests (no model needed). Same arguments and messages;
// the "model folder" argument says how it behaves:
//   ok         copies the input to the output
//   crash-dml  crashes hard on the graphics card (like a driver crash), works on the processor
//   crash-all  crashes hard every time
//   error-all  reports an error and exits with code 1
//   hang       says it's working and never finishes (for stop tests)
import fs from 'node:fs/promises';

const [input, output, behaviour, provider] = process.argv.slice(2);
const send = (m) => new Promise((resolve) => process.send(m, () => resolve()));

await send({ type: 'progress', fraction: 0.25 });
if (behaviour === 'crash-all' || (behaviour === 'crash-dml' && provider === 'dml')) process.abort();
if (behaviour === 'error-all') {
  await send({ type: 'error', message: 'the model could not start' });
  process.exit(1);
}
if (behaviour === 'hang') setInterval(() => {}, 1000);
else {
  await fs.copyFile(input, output);
  await send({ type: 'progress', fraction: 1 });
  await send({ type: 'done', provider });
  process.exit(0);
}
