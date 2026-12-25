// The scrolling ticker's settings (R125-R130): defaults and repair. Shared by the main process and the page.
export const TICKER_SIZES = { min: 30, max: 76 }; // text height in video pixels
export const TICKER_PLACES = ['top', 'bottom'];
export const MAX_TICKER_TEXT = 2000;
export const MAX_TICKER_LABEL = 24;

const COLOUR = /^#[0-9a-f]{6}$/i;
const colour = (v, fallback) => (COLOUR.test(v) ? v : fallback);
const clamp = (v, lo, hi, fallback) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
const words = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

/** Off and empty at first, so an update never adds anything to someone's videos. */
export const defaultTicker = () => ({
  on: false, text: '', label: '', place: 'top', colour: '#4f46e5', textColour: '#ffffff', strength: 0.9, size: 46, speed: 0.2,
});

export function normalizeTicker(v) {
  const d = defaultTicker();
  return {
    on: v?.on === true,
    text: words(v?.text, MAX_TICKER_TEXT),
    label: words(v?.label, MAX_TICKER_LABEL),
    place: TICKER_PLACES.includes(v?.place) ? v.place : d.place,
    colour: colour(v?.colour, d.colour),
    textColour: colour(v?.textColour, d.textColour),
    strength: clamp(v?.strength, 0, 1, d.strength),
    size: clamp(v?.size, TICKER_SIZES.min, TICKER_SIZES.max, d.size),
    speed: clamp(v?.speed, 0, 1, d.speed),
  };
}

/** The messages, one per line; empty lines are left out. */
export const tickerMessages = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
