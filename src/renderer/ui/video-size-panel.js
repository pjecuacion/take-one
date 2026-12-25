// Picture → Video size: 1080p, 1440p or 4K, and how much space a minute takes (R135, R138).
import { DEFAULT_VIDEO_SIZE, megabytesPerMinute, VIDEO_SIZES } from '../../shared/video-size.js';

const $ = (selector) => document.querySelector(selector);

export const videoSizeNote = (size) => `A minute of video takes up to about ${megabytesPerMinute(size)} MB.`;

/** onBigger(): a size above 1080p was chosen, so the camera's 4K picture is worth having (R137). */
export function mountVideoSizePanel(state, { onBigger }) {
  const buttons = Object.fromEntries(VIDEO_SIZES.map((size) => [size, $(`#video-size-${size}`)]));
  const note = $('#video-size-note');
  let locked = false;

  function choose(videoSize) {
    if (videoSize === state.get().videoSize) return;
    state.update((s) => ({ ...s, videoSize }));
    if (videoSize !== DEFAULT_VIDEO_SIZE) onBigger();
  }

  function render({ videoSize }) {
    for (const [size, button] of Object.entries(buttons)) {
      button.classList.toggle('active', size === videoSize);
      button.disabled = locked;
    }
    note.textContent = videoSizeNote(videoSize);
  }

  for (const [size, button] of Object.entries(buttons)) button.addEventListener('click', () => choose(size));
  state.subscribe(render);
  render(state.get());
  return {
    setLocked(on) {
      locked = on;
      render(state.get());
    },
  };
}
