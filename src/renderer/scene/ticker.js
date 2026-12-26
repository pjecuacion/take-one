// The scrolling ticker: a bar across the picture with your messages going by, and a label that stays put. It
// is drawn last, so it never moves when the layout does.
import { tickerMessages } from '../../shared/settings-ticker.js';

const FONT = '"Segoe UI"';
const BAR = 1.9; // bar height, in text heights
const PAD = 0.8; // either side of the label, and before the first message
const GAP = 2.4; // between two messages, with the dot in the middle
const DOT = 0.12;
const SLOW = 90; // pixels a second with the slider all the way left
const FAST = 450;
/** Shown in the preview while the box is empty, so you can judge the look before typing (BUG-038). */
export const SAMPLE = ['This is a sample', 'Your messages go here'];
const LONGEST_STEP = 0.1; // seconds: after a pause it carries on where it was

/** Where the bar goes. In 9:16 it keeps clear of the buttons and titles apps put over a Short. */
export function tickerBar(out, { size, place }) {
  const h = size * BAR;
  const [top, bottom] = out.h > out.w * 1.5 ? [0.1, 0.8] : [0, 1];
  return { y: place === 'top' ? out.h * top : out.h * bottom - h, h };
}

/** Every message on show: [{ text, x, width }]. moved: pixels gone by; it repeats without end. */
export function tickerRow(messages, { from, to, moved, gap }) {
  const total = messages.reduce((sum, m) => sum + m.width + gap, 0);
  const row = [];
  for (let x = from - (moved % total), i = 0; x < to; i += 1) {
    const { text, width } = messages[i % messages.length];
    row.push({ text, width, x });
    x += width + gap;
  }
  return row;
}

function drawLabel(ctx, text, { y, h }, { size, colour, textColour }) {
  if (!text) return 0;
  ctx.font = `600 ${size}px ${FONT}`;
  const w = ctx.measureText(text).width + 2 * PAD * size;
  ctx.fillStyle = textColour;
  ctx.fillRect(0, y, w, h);
  ctx.fillStyle = colour;
  ctx.fillText(text, PAD * size, y + h / 2);
  return w;
}

function drawMessages(ctx, texts, { left, right, bar, moved }, { size, textColour }) {
  const gap = GAP * size;
  const middle = bar.y + bar.h / 2;
  ctx.beginPath();
  ctx.rect(left, bar.y, right - left, bar.h);
  ctx.clip();
  ctx.font = `${size}px ${FONT}`;
  ctx.fillStyle = textColour;
  const messages = texts.map((text) => ({ text, width: ctx.measureText(text).width }));
  for (const { text, x, width } of tickerRow(messages, { from: left + PAD * size, to: right, moved, gap })) {
    if (x + width + gap < left) continue;
    ctx.fillText(text, x, middle);
    ctx.beginPath();
    ctx.arc(x + width + gap / 2, middle, DOT * size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Counts the movement frame by frame, so changing the speed never makes the text jump. */
export function createTicker() {
  let moved = 0;
  let last = null;
  let wasSample = false;

  return function paint(ctx, { out, ticker, preview }, timeMs) {
    const yours = ticker?.on ? tickerMessages(ticker.text) : [];
    const sample = Boolean(ticker?.on && preview && !yours.length);
    const texts = sample ? SAMPLE : yours;
    if (!texts.length || sample !== wasSample) [moved, last] = [0, null]; // it starts at your first message
    wasSample = sample;
    if (!texts.length) return;
    const seconds = last === null ? 0 : Math.min(LONGEST_STEP, Math.max(0, timeMs - last) / 1000);
    last = timeMs;
    moved += seconds * (SLOW + (FAST - SLOW) * ticker.speed);
    const bar = tickerBar(out, ticker);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.textRendering = 'geometricPrecision'; // letters may sit between pixels, so slow text glides
    ctx.globalAlpha = ticker.strength;
    ctx.fillStyle = ticker.colour;
    ctx.fillRect(0, bar.y, out.w, bar.h);
    ctx.globalAlpha = 1;
    const left = drawLabel(ctx, ticker.label.trim(), bar, ticker);
    drawMessages(ctx, texts, { left, right: out.w, bar, moved }, ticker);
    ctx.restore();
  };
}
