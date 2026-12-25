// Camera and mic: list them, pick the saved one, open streams, explain errors in plain words.
const NOUN = { camera: 'camera', mic: 'microphone' };
const PSEUDO_MICS = new Set(['default', 'communications']);

async function unlockLabels(kinds) {
  for (const kind of kinds) {
    const stream = await navigator.mediaDevices.getUserMedia({ [kind]: true }).catch(() => null);
    stream?.getTracks().forEach((t) => t.stop());
  }
}

function toDevices(all, kind, fallbackName) {
  return all
    .filter((d) => d.kind === kind && d.deviceId && !PSEUDO_MICS.has(d.deviceId))
    .map((d, i) => ({ id: d.deviceId, label: d.label || `${fallbackName} ${i + 1}` }));
}

export async function listDevices() {
  let all = await navigator.mediaDevices.enumerateDevices();
  const missing = [];
  if (all.some((d) => d.kind === 'videoinput' && !d.label)) missing.push('video');
  if (all.some((d) => d.kind === 'audioinput' && !d.label)) missing.push('audio');
  if (missing.length) {
    await unlockLabels(missing);
    all = await navigator.mediaDevices.enumerateDevices();
  }
  return { cameras: toDevices(all, 'videoinput', 'Camera'), mics: toDevices(all, 'audioinput', 'Microphone') };
}

export function pickDevice(devices, saved) {
  if (!devices.length) return { device: null, fellBack: false };
  const byId = saved?.id && devices.find((d) => d.id === saved.id);
  if (byId) return { device: byId, fellBack: false };
  const byName = saved?.label && devices.find((d) => d.label === saved.label);
  if (byName) return { device: byName, fellBack: false };
  return { device: devices[0], fellBack: Boolean(saved?.id || saved?.label) };
}

/** In 4K at least 24 frames a second: many webcams only do 4K at 15, which looks choppy (R133). */
export function videoConstraints(id, in4k = false) {
  return {
    audio: false,
    video: {
      ...(id ? { deviceId: { exact: id } } : {}),
      width: { ideal: in4k ? 3840 : 1920 },
      height: { ideal: in4k ? 2160 : 1080 },
      frameRate: { ideal: 30, max: 30, ...(in4k ? { min: 24 } : {}) },
    },
  };
}

export function audioConstraints(id, noiseReduction) {
  return {
    video: false,
    audio: {
      ...(id ? { deviceId: { exact: id } } : {}),
      echoCancellation: false,
      autoGainControl: false,
      noiseSuppression: Boolean(noiseReduction),
      sampleRate: { ideal: 48000 },
    },
  };
}

/** With 4K on, a camera that can't keep up at any size is opened the normal way. */
export async function openCamera(id, in4k = false) {
  const open = (big) => navigator.mediaDevices.getUserMedia(videoConstraints(id, big));
  if (!in4k) return open(false);
  try {
    return await open(true);
  } catch (err) {
    if (err?.name !== 'OverconstrainedError') throw err;
    return open(false);
  }
}
export const openMic = (id, noiseReduction) => navigator.mediaDevices.getUserMedia(audioConstraints(id, noiseReduction));

export function describeMediaError(err, kind) {
  const noun = NOUN[kind];
  switch (err?.name) {
    case 'NotReadableError':
    case 'AbortError':
      return {
        title: `Your ${noun} is busy`,
        detail: 'Another app is using it (OBS, Zoom or Teams?). Close that app, then press Try again.',
        action: 'retry',
      };
    case 'NotAllowedError':
    case 'SecurityError':
      return {
        title: `Windows is blocking the ${noun}`,
        detail: 'Open Windows Settings and allow desktop apps to use it.',
        action: 'privacy',
      };
    case 'NotFoundError':
    case 'OverconstrainedError':
      return { title: `No ${noun} found`, detail: 'Plug one in. It will show up here by itself.', action: null };
    default:
      return { title: `Something went wrong with the ${noun}`, detail: err?.message || String(err), action: 'retry' };
  }
}

export function watchDevices(onChange) {
  navigator.mediaDevices.addEventListener('devicechange', onChange);
  return () => navigator.mediaDevices.removeEventListener('devicechange', onChange);
}
