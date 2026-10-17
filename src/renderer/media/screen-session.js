// The screen (or window) being recorded. Opened through the source the main process was told
// about, or in tests from the second fake camera. Says when it goes away (e.g. the window closed).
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
    video: { frameRate: { ideal: 30, max: 30 }, width: { max: 1920 }, height: { max: 1080 } },
    audio: sound,
  });
}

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
      s.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (stream === s) onEnded();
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
