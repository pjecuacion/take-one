// Keeps the chosen camera and mic open, follows plug/unplug, and explains problems.
import { describeMediaError, listDevices, openCamera, openMic, pickDevice, watchDevices } from './devices.js';
import { closeMessage, showMessage } from '../ui/messages.js';

const NOUN = { camera: 'camera', mic: 'microphone' };
const KINDS = ['camera', 'mic'];
const live = (track) => (track && track.readyState !== 'ended' ? track : null);

export function createMediaSession({ state, onStreams, onDevices }) {
  let devices = { cameras: [], mics: [] };
  const streams = { camera: null, mic: null };
  const latest = { camera: 0, mic: 0 }; // only the newest open() of each kind may win
  let locked = false;
  let cameraWanted = state.get().source !== 'screen'; // Screen only turns the camera off (R49)
  const wanted = (kind) => kind !== 'camera' || cameraWanted;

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

  const remember = (kind, device) => state.update((s) => ({ ...s, [kind]: { id: device.id, label: device.label } }));

  async function open(kind, device) {
    const mine = ++latest[kind];
    stop(kind); // free the device first: some webcams can only be opened once
    if (!wanted(kind)) {
      if (device) remember(kind, device); // opened when the camera is wanted again
    } else if (!device) {
      problem(kind, { name: 'NotFoundError' });
    } else {
      try {
        const stream = kind === 'camera'
          ? await openCamera(device.id, state.get().camera4k)
          : await openMic(device.id, state.get().noiseReduction);
        if (mine !== latest[kind]) {
          stream.getTracks().forEach((t) => t.stop()); // a newer pick replaced this one
          return;
        }
        streams[kind] = stream;
        closeMessage(`media-${kind}`);
        remember(kind, device);
      } catch (err) {
        if (mine === latest[kind]) problem(kind, err);
      }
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

  /** Re-list devices and reopen any that died (unplugged, or ended during a take). */
  async function recheck() {
    devices = await listDevices();
    onDevices(devices, selected());
    if (locked) return; // while recording, the recorder deals with an unplugged device
    for (const kind of KINDS) {
      if (wanted(kind) && !live(streams[kind]?.getTracks()[0])) await choose(kind);
    }
  }

  return {
    async start() {
      devices = await listDevices();
      for (const kind of KINDS) {
        if (wanted(kind)) await choose(kind);
      }
      onDevices(devices, selected());
      watchDevices(recheck);
    },
    /** Off: stop the camera (its light goes out). On: open it again. */
    setCameraWanted(on) {
      if (cameraWanted === on) return undefined;
      cameraWanted = on;
      if (on) return choose('camera');
      latest.camera += 1; // a camera still opening must not come back
      stop('camera');
      closeMessage('media-camera'); // an old camera problem doesn't matter now
      onStreams(streams);
      return undefined;
    },
    pick: (kind, id) => open(kind, listOf(kind).find((d) => d.id === id)),
    setNoiseReduction(on) {
      state.update((s) => ({ ...s, noiseReduction: on }));
      return reopen('mic');
    },
    setCamera4k(on) {
      state.update((s) => ({ ...s, camera4k: on }));
      return reopen('camera');
    },
    setLocked(on) {
      locked = on;
      if (!on) recheck(); // a device may have been unplugged or re-plugged during the take
    },
    cameraTrack: () => live(streams.camera?.getVideoTracks()[0]),
    micTrack: () => live(streams.mic?.getAudioTracks()[0]),
  };
}
