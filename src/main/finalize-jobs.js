// Tracks tidy-up jobs so the app never quits halfway through writing an MP4.
const running = new Set();

export function trackFinalize(promise) {
  running.add(promise);
  promise.finally(() => running.delete(promise)).catch(() => {});
  return promise;
}

export async function waitForFinalizes() {
  await Promise.allSettled([...running]);
}
