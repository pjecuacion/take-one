// Sends jobs to look-worker.js: ask('bake', { look }) → a promise of the answer.
export function createLookJobs({ worker = new Worker(new URL('./look-worker.js', import.meta.url), { type: 'module' }) } = {}) {
  const waiting = new Map();
  let count = 0;
  const fail = (reason) => {
    for (const { reject } of waiting.values()) reject(new Error(reason));
    waiting.clear();
  };
  worker.onmessage = ({ data: { id, result, error } }) => {
    const job = waiting.get(id);
    waiting.delete(id);
    if (error) job?.reject(new Error(error));
    else job?.resolve(result);
  };
  worker.onerror = () => fail("The colour filters couldn't start.");

  return function ask(job, input, transfer = []) {
    count += 1;
    const id = count;
    return new Promise((resolve, reject) => {
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, job, ...input }, transfer);
    });
  };
}
