// "Whoosh" under Layout: which sound a change of layout gets in the saved video, how loud, and Listen.
import { makeWhoosh, WHOOSH_RATE, whooshPeak } from '../../shared/whoosh.js';

const $ = (selector) => document.querySelector(selector);

function createPlayer() {
  let ctx = null;
  return ({ sound, volume }) => {
    ctx ??= new AudioContext({ sampleRate: WHOOSH_RATE });
    ctx.resume().catch(() => {});
    const samples = makeWhoosh(sound);
    const buffer = ctx.createBuffer(1, samples.length, WHOOSH_RATE);
    buffer.copyToChannel(samples, 0);
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = whooshPeak(volume);
    source.buffer = buffer;
    source.connect(gain).connect(ctx.destination);
    source.start();
  };
}

export function mountWhooshPanel(state) {
  const el = { sound: $('#whoosh-sound'), volume: $('#whoosh-volume'), listen: $('#whoosh-listen') };
  const play = createPlayer();
  let locked = false;
  const set = (changes) => state.update((s) => ({ ...s, whoosh: { ...s.whoosh, ...changes } }));
  el.sound.addEventListener('change', () => set({ sound: el.sound.value }));
  el.volume.addEventListener('input', () => set({ volume: Number(el.volume.value) }));
  el.listen.addEventListener('click', () => play(state.get().whoosh));

  function render({ whoosh, layout }) {
    el.sound.value = whoosh.sound;
    el.volume.value = String(whoosh.volume);
    $('#whoosh-options').hidden = whoosh.sound === 'off';
    $('#whoosh-cut').hidden = layout.transition !== 'cut';
    el.listen.disabled = locked; // the mic would record it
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
