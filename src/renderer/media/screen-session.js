// The screen (or window) being recorded. Opened through the source the main process was told
// about, or in tests from the second fake camera. Says when it goes away (e.g. the window closed).
// Sharp enough to zoom in on: more than the video's 1080p, but not so much that it slows takes down.
const BIGGEST = { width: { max: 2560 }, height: { max: 1440 } };
const live = (track) => (track && track.readyState !== 'ended' ? track : null);

async function openTestScreen(sound) {
  const cameras = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  const video = await navigator.mediaDevices.getUserMedia({
    video: { deviceId: { exact: cameras.at(-1).deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } },
  });
  if (!sound) return video;
  const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
  return new MediaStream([...video.getTracks(), ...audio.getTracks()]);
}

async function openRealScreen(source, sound) {
  await window.takeOne.screen.choose(source.id, sound);
  return navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: { ideal: 30, max: 30 }, ...BIGGEST },
    audio: sound,
  });
}

/** onEnded({ atOnce }): it went away; atOnce: it had already ended when Windows handed it over. */
export function createScreenSession({ onEnded, onChange }) {
  let stream = null;
  let latest = 0; // only the newest open() may win

  function stop() {
    stream?.getTracks().forEach((t) => t.stop());
    stream = null;
  }

  return {
    /** source = { id, name } from the picker; sound = include computer sound. */
    async open(source, sound) {
      const mine = ++latest;
      stop();
      const s = source.id.startsWith('test:') ? await openTestScreen(sound) : await openRealScreen(source, sound);
      if (mine !== latest) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = s;
      const [track] = s.getVideoTracks();
      const atOnce = !live(track);
      track?.addEventListener('ended', () => {
        if (stream === s) onEnded({ atOnce });
      });
      onChange();
    },
    close() {
      latest += 1;
      stop();
      onChange();
    },
    videoTrack: () => live(stream?.getVideoTracks()[0]),
    audioTrack: () => live(stream?.getAudioTracks()[0]),
  };
}
