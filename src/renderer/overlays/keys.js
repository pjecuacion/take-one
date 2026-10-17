// Keyboard shortcuts for overlays → a command. Typing in a text box is never hijacked, but
// sliders, checkboxes and colour pickers don't block the shortcuts.
const TEXT_INPUTS = new Set(['text', 'search', 'number', 'email', 'url', 'password', 'tel']);
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

function isTyping(targetTag, targetType) {
  if (targetTag === 'TEXTAREA' || targetTag === 'SELECT') return true;
  return targetTag === 'INPUT' && TEXT_INPUTS.has(targetType || 'text');
}

export function keyToCommand({ key, ctrlKey, shiftKey, targetTag, targetType }) {
  if (isTyping(targetTag, targetType)) return null;
  const k = key.length === 1 ? key.toLowerCase() : key;
  if (ctrlKey) {
    if (k === 'z') return { type: shiftKey ? 'redo' : 'undo' };
    if (k === 'y') return { type: 'redo' };
    if (k === 'd') return { type: 'duplicate' };
    return null;
  }
  if (k === 'Delete' || k === 'Backspace') return { type: 'remove' };
  if (k === 'Escape') return { type: 'deselect' };
  if (ARROWS[k]) {
    if (targetType === 'range') return null; // arrow keys move the slider
    const step = shiftKey ? 10 : 1;
    const [dx, dy] = ARROWS[k];
    return { type: 'nudge', dx: dx * step + 0, dy: dy * step + 0 };
  }
  return null;
}
