// Camera and mic dropdowns, the level bar, the noise switch and the voice clean-up switch.
import { levelPercent } from '../media/mic-meter.js';
import { cameraSizeNote } from './camera-size-note.js';
import { eyeContactTip } from './eye-contact-tip.js';

const $ = (selector) => document.querySelector(selector);

function fill(select, devices, selectedId, emptyText) {
  select.replaceChildren();
  if (!devices.length) {
    select.append(new Option(emptyText, ''));
    return;
  }
  for (const d of devices) select.append(new Option(d.label, d.id, false, d.id === selectedId));
}

export function mountDevicePanel({ onPickCamera, onPickMic, on4k, onNoise, onVoice }) {
  const camera = $('#camera-select');
  const mic = $('#mic-select');
  const level = $('#mic-level');
  const in4k = $('#camera-4k-toggle');
  const sizeNote = $('#camera-size-note');
  const noise = $('#noise-toggle');
  const voice = $('#voice-toggle');
  const eyeTip = $('#eye-contact-tip');
  let shown = 0; // the bar falls back slowly so short sounds stay readable
  let cameraList = [];
  let cameraSize = null;
  const showSize = () => {
    sizeNote.textContent = cameraSizeNote(in4k.checked, cameraSize);
    sizeNote.hidden = !sizeNote.textContent;
  };
  const showEyeTip = () => {
    eyeTip.textContent = eyeContactTip(cameraList, camera.value);
    eyeTip.hidden = !eyeTip.textContent;
  };
  camera.addEventListener('change', () => {
    showEyeTip();
    onPickCamera(camera.value);
  });
  mic.addEventListener('change', () => onPickMic(mic.value));
  in4k.addEventListener('change', () => {
    showSize();
    on4k(in4k.checked);
  });
  noise.addEventListener('change', () => onNoise(noise.checked));
  voice.addEventListener('change', () => onVoice(voice.checked));

  return {
    setDevices({ cameras, mics }, { cameraId, micId }) {
      fill(camera, cameras, cameraId, 'No camera found');
      fill(mic, mics, micId, 'No microphone found');
      cameraList = cameras;
      showEyeTip();
    },
    set4k(on) {
      in4k.checked = on;
      showSize();
    },
    /** size: { width, height } the camera really sends, or null when it's off. */
    setCameraSize(size) {
      cameraSize = size;
      showSize();
    },
    setNoise(on) {
      noise.checked = on;
    },
    setVoice(on) {
      voice.checked = on;
    },
    setLevel({ peakDb, clipping }) {
      shown = Math.max(levelPercent(peakDb), shown - 3);
      level.style.width = `${shown.toFixed(1)}%`;
      level.classList.toggle('clipping', clipping);
    },
    setLocked(locked) {
      camera.disabled = locked;
      mic.disabled = locked;
      in4k.disabled = locked;
      noise.disabled = locked;
      voice.disabled = locked; // a take's clean-up is chosen when it starts
    },
  };
}
