// "Zoom to mouse" under Record: the button, how much, and why it can't be used right now.
import { ZOOM_AMOUNTS } from '../../shared/settings-source.js';

const HINTS = {
  ready: 'From any app, even while recording: Ctrl+Alt+Z.',
  window: 'Zoom works when you record a whole screen, not one window.',
  hidden: "Just you doesn't show the screen, so there's nothing to zoom.",
  none: '',
};
const buttonFor = (amount) => document.querySelector(`[data-zoom="${amount}"]`);

export function mountZoomPanel({ onToggle, onAmount }) {
  const toggle = document.querySelector('#screen-zoom');
  const hint = document.querySelector('#screen-zoom-hint');
  toggle.addEventListener('click', onToggle);
  for (const amount of ZOOM_AMOUNTS) buttonFor(amount).addEventListener('click', () => onAmount(amount));

  /** why: a key of HINTS; 'ready' means it can be used. */
  return function render({ on, amount, why }) {
    toggle.textContent = on ? 'Zoom out' : 'Zoom in';
    toggle.disabled = why !== 'ready';
    toggle.setAttribute('aria-pressed', String(on));
    for (const a of ZOOM_AMOUNTS) buttonFor(a).classList.toggle('active', a === amount);
    hint.textContent = HINTS[why];
    hint.hidden = !hint.textContent;
  };
}
