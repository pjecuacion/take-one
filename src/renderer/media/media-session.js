// Keeps the chosen camera and mic open, follows plug/unplug, and explains problems.
import { describeMediaError, listDevices, openCamera, openMic, pickDevice, watchDevices } from './devices.js';
import { closeMessage, showMessage } from '../ui/messages.js';

const NOUN = { camera: 'camera', mic: 'microphone' };
const KINDS = ['camera', 'mic'];

export function createMediaSession({ state, onStreams, onDevices }) {
  let devices = { cameras: [], mics: [] };
  const streams = { camera: null, mic: null };
  let locked = false;

  const listOf = (kind) => (kind === 'camera' ? devices.cameras : devices.mics);
  const selected = () => ({ cameraId: state.get().camera?.id, micId: state.get().mic?.id });

  function stop(kind) {
    streams[kind]?.getTracks().forEach((t) => t.stop());
    streams[kind] = null;
  }

  function problem(kind, err) {
    const info = describeMediaError(err, kind);
    const retry = { label: 'Try again', onClick: () => reopen(kind) };
    const actions = info.action === 'privacy'
      ? [{ label: 'Open settings', onClick: () => window.takeOne.files.openPrivacy(kind), keepOpen: true }, retry]
      : info.action === 'retry' ? [retry] : [];
    showMessage({ title: info.title, detail: info.detail, tone: 'error', actions, key: `media-${kind}` });
  }

  async function open(kind, device) {
    stop(kind);
    if (device) {
      try {
        streams[kind] = kind === 'camera'
          ? await openCamera(device.id)
          : await openMic(device.id, state.get().noiseReduction);
        closeMessage(`media-${kind}`);
        state.update((s) => ({ ...s, [kind]: { id: device.id, label: device.label } }));
      } catch (err) {
        problem(kind, err);
      }
    } else {
      problem(kind, { name: 'NotFoundError' });
    }
    onDevices(devices, selected());
    onStreams(streams);
  }

  async function choose(kind) {
    const saved = state.get()[kind];
    const { device, fellBack } = pickDevice(listOf(kind), saved);
    if (fellBack && device) {
      showMessage({
        title: `We switched to another ${NOUN[kind]}`,
        detail: `${saved.label || 'Your saved one'} wasn't found, so we're using ${device.label}.`,
        tone: 'warn', timeoutMs: 10_000, key: `switch-${kind}`,
      });
    }
    await open(kind, device);
  }

  function reopen(kind) {
    const id = state.get()[kind]?.id;
    return open(kind, listOf(kind).find((d) => d.id === id) ?? pickDevice(listOf(kind), null).device);
  }

  async function onPlugChange() {
    devices = await listDevices();
    onDevices(devices, selected());
    if (locked) return; // while recording, the recorder deals with an unplugged device
    for (const kind of KINDS) {
      const track = streams[kind]?.getTracks()[0];
      if (!track || track.readyState === 'ended') await choose(kind);
    }
  }

  return {
    async start() {
      devices = await listDevices();
      for (const kind of KINDS) await choose(kind);
      watchDevices(onPlugChange);
    },
    pick: (kind, id) => open(kind, listOf(kind).find((d) => d.id === id)),
    setNoiseReduction(on) {
      state.update((s) => ({ ...s, noiseReduction: on }));
      return reopen('mic');
    },
    setLocked(on) { locked = on; },
    cameraTrack: () => streams.camera?.getVideoTracks()[0] ?? null,
    micTrack: () => streams.mic?.getAudioTracks()[0] ?? null,
  };
}
