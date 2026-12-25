// "Ticker": your messages, how the scrolling bar looks, and its on/off switch. It stays usable during a take.
import { MAX_TICKER_LABEL, MAX_TICKER_TEXT, TICKER_PLACES, TICKER_SIZES, tickerMessages } from '../../shared/settings-ticker.js';

const $ = (selector) => document.querySelector(selector);
const FIELDS = ['text', 'label', 'colour', 'textColour', 'strength', 'size', 'speed'];

export function mountTickerPanel(state) {
  const set = (changes) => state.update((s) => ({ ...s, ticker: { ...s.ticker, ...changes } }));
  const fields = Object.fromEntries(FIELDS.map((name) => [name, $(`#ticker-${name}`)]));
  fields.text.maxLength = MAX_TICKER_TEXT;
  fields.label.maxLength = MAX_TICKER_LABEL;
  Object.assign(fields.size, TICKER_SIZES);

  $('#ticker-toggle').addEventListener('change', (event) => set({ on: event.target.checked }));
  for (const place of TICKER_PLACES) $(`#ticker-${place}`).addEventListener('click', () => set({ place }));
  for (const [name, input] of Object.entries(fields)) {
    input.addEventListener('input', () => set({ [name]: input.type === 'range' ? Number(input.value) : input.value }));
  }

  function render({ ticker }) {
    $('#ticker-toggle').checked = ticker.on;
    $('#ticker-options').hidden = !ticker.on;
    $('#ticker-empty').hidden = !ticker.on || tickerMessages(ticker.text).length > 0;
    for (const place of TICKER_PLACES) $(`#ticker-${place}`).classList.toggle('active', place === ticker.place);
    for (const [name, input] of Object.entries(fields)) {
      if (document.activeElement !== input) input.value = String(ticker[name]);
    }
  }

  state.subscribe(render);
  render(state.get());
}
