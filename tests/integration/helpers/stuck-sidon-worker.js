// A stand-in for worker/sidon-worker.js that gets stuck (BUG-034). Same arguments and messages; the
// "model folder" argument says how:
//   stuck-dml    goes quiet on the graphics card, works on the processor
//   stuck-all    goes quiet every time
//   stuck-exit   finishes the sound and says so, but its process never closes
//   slow         keeps reporting progress for longer than the quiet limit, then finishes
import fs from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';

const [input, output, behaviour, provider] = process.argv.slice(2);
const send = (m) => new Promise((resolve) => process.send(m, () => resolve()));
process.on('disconnect', () => process.exit(1)); // never outlives the test run
const stayOpen = () => setInterval(() => {}, 1000);

await send({ type: 'step', name: 'opening the model' });
if (behaviour === 'stuck-all' || (behaviour === 'stuck-dml' && provider === 'dml')) stayOpen();
else {
  for (let i = 1; behaviour === 'slow' && i <= 8; i++) {
    await wait(250);
    await send({ type: 'progress', fraction: i / 10 });
  }
  await fs.copyFile(input, output);
  await send({ type: 'done', provider });
  if (behaviour === 'stuck-exit') stayOpen();
  else process.exit(0);
}
