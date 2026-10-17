// Camera and mic dropdowns, the level bar and the noise switch.
import { levelPercent } from '../media/mic-meter.js';

const $ = (selector) => document.querySelector(selector);

function fill(select, devices, selectedId, emptyText) {
  select.replaceChildren();
  if (!devices.length) {
    select.append(new Option(emptyText, ''));
    return;
  }
  for (const d of devices) select.append(new Option(d.label, d.id, false, d.id === selectedId));
}

export function mountDevicePanel({ onPickCamera, onPickMic, onNoise }) {
  const camera = $('#camera-select');
  const mic = $('#mic-select');
  const level = $('#mic-level');
  const noise = $('#noise-toggle');
  camera.addEventListener('change', () => onPickCamera(camera.value));
  mic.addEventListener('change', () => onPickMic(mic.value));
  noise.addEventListener('change', () => onNoise(noise.checked));

  return {
    setDevices({ cameras, mics }, { cameraId, micId }) {
      fill(camera, cameras, cameraId, 'No camera found');
      fill(mic, mics, micId, 'No microphone found');
    },
    setNoise(on) {
      noise.checked = on;
    },
    setLevel({ peakDb, clipping }) {
      level.style.width = `${levelPercent(peakDb)}%`;
      level.classList.toggle('clipping', clipping);
    },
    setLocked(locked) {
      camera.disabled = locked;
      mic.disabled = locked;
      noise.disabled = locked;
    },
  };
}
