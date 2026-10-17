// "Record": Camera, Screen + camera or Screen only, plus the chosen screen, computer sound and gap colour.
import { isScreenSource } from '../../shared/settings-source.js';

const $ = (selector) => document.querySelector(selector);
const BUTTONS = { camera: '#source-camera', 'screen+camera': '#source-screen-camera', screen: '#source-screen' };

export function mountSourcePanel(state, { onChooseScreen }) {
  const buttons = Object.fromEntries(Object.entries(BUTTONS).map(([source, id]) => [source, $(id)]));
  const options = $('#screen-options');
  const name = $('#screen-name');
  const sound = $('#screen-sound');
  const fill = $('#screen-fill');
  const choose = $('#screen-choose');
  let locked = false;
  const setScreen = (changes) => state.update((s) => ({ ...s, screen: { ...s.screen, ...changes } }));

  for (const [source, button] of Object.entries(buttons)) {
    button.addEventListener('click', () => state.update((s) => ({ ...s, source })));
  }
  choose.addEventListener('click', () => onChooseScreen());
  sound.addEventListener('change', () => setScreen({ sound: sound.checked }));
  fill.addEventListener('input', () => setScreen({ fill: fill.value }));

  function render(s) {
    for (const [source, button] of Object.entries(buttons)) {
      button.classList.toggle('active', s.source === source);
      button.disabled = locked;
    }
    options.hidden = !isScreenSource(s.source);
    name.textContent = s.screen.name ?? 'Choose…';
    sound.checked = s.screen.sound;
    $('#screen-sound-tip').hidden = !s.screen.sound;
    if (document.activeElement !== fill) fill.value = s.screen.fill;
    choose.disabled = locked;
    sound.disabled = locked;
  }

  state.subscribe(render);
  render(state.get());
  return {
    setLocked(on) {
      locked = on;
      render(state.get());
    },
  };
}
