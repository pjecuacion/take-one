// Plays the script: scrolls the reader at the chosen speed until the end, or until paused.
// Scrolling by hand (mouse wheel) moves the reading position too.
import { advance, pxPerSecond } from './scroller.js';

export function createPlayer(reader, getSettings, onChange) {
  let playing = false;
  let pos = 0;
  let last = 0;
  let ours = false; // true while the scroll event comes from our own scrolling
  const max = () => Math.max(0, reader.scrollHeight - reader.clientHeight);

  function show() {
    ours = true;
    reader.scrollTop = pos;
  }

  function step(now) {
    if (!playing) return;
    const dt = last ? now - last : 0;
    last = now;
    const s = getSettings();
    pos = advance(pos, dt, pxPerSecond(s.speed, s.fontSize), max());
    show();
    if (pos >= max()) pause();
    else requestAnimationFrame(step);
  }

  function play() {
    if (playing) return;
    if (pos >= max() - 1) pos = 0; // at the end: start again from the top
    playing = true;
    last = 0;
    onChange(true);
    requestAnimationFrame(step);
  }

  function pause() {
    if (!playing) return;
    playing = false;
    onChange(false);
  }

  reader.addEventListener('scroll', () => {
    if (ours) ours = false;
    else pos = reader.scrollTop;
  });

  return {
    play,
    pause,
    toggle: () => (playing ? pause() : play()),
    toStart() {
      pos = 0;
      show();
    },
    jump(px) {
      pos = Math.min(max(), Math.max(0, pos + px));
      show();
    },
    playing: () => playing,
  };
}
