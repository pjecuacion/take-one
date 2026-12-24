// The keys that work from any app (0.16.0): which ones are allowed, and how they're shown.
// A key is written the way Electron wants it, e.g. 'Control+Alt+1'.
const MODIFIERS = ['Control', 'Alt', 'Shift'];
const SHOWN = { Control: 'Ctrl' };
const NAME = /^([A-Z0-9]|num[0-9]|F([1-9]|1[0-9]|2[0-4]))$/;
const isF = (name) => /^F\d+$/.test(name);

/** 'Control+Alt+1' → { held: ['Control', 'Alt'], name: '1' }; null if it isn't a key at all. */
function parse(key) {
  if (typeof key !== 'string') return null;
  const parts = key.split('+');
  const name = parts.pop();
  const held = MODIFIERS.filter((m) => parts.includes(m));
  return NAME.test(name) && held.join() === parts.join() ? { held, name } : null;
}

export const keyLabel = (key) => key.split('+').map((part) => SHOWN[part] ?? part.replace('num', 'Num ')).join('+');

/** What a key press is called, or null while only Ctrl, Alt or Shift is down. */
export function keyFromEvent({ code, ctrlKey, altKey, shiftKey }) {
  const name = code.replace(/^(Key|Digit)/, '').replace(/^Numpad(?=\d$)/, 'num');
  if (/^(Control|Alt|Shift|Meta)/.test(code)) return null;
  return [ctrlKey && 'Control', altKey && 'Alt', shiftKey && 'Shift', name].filter(Boolean).join('+');
}

/** Why a key can't be used, or null when it can. */
export function keyProblem(key) {
  const parsed = parse(key);
  if (!parsed) return 'Use a letter, a number or F1 to F24, together with Ctrl or Alt.';
  const { held, name } = parsed;
  if (['F8', 'F9'].includes(name)) return 'Take One uses F8 for the teleprompter and F9 to record.';
  if (key === 'F12') return 'Windows keeps F12 for itself. Add Ctrl or Alt.';
  if (key === 'Alt+F4') return 'Alt+F4 closes windows.';
  if (!isF(name) && !held.includes('Control') && !held.includes('Alt')) return 'Add Ctrl or Alt, or you could no longer type it.';
  return null;
}

/** Other apps often use a key with only one of Ctrl, Alt and Shift, or none: it stops working there. */
export const isCommonKey = (key) => parse(key).held.length < 2;
