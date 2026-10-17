// Banners at the top of the window: info, warnings and errors, with optional buttons.

function make(tag, className, text = '') {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

/**
 * Show a banner. A `key` replaces any open banner with the same key instead of stacking.
 * tone: 'info' | 'ok' | 'warn' | 'error'.
 */
export function showMessage({ title, detail = '', tone = 'info', actions = [], timeoutMs = 0, key = null }) {
  const root = document.getElementById('messages');
  if (key) root.querySelector(`[data-key="${key}"]`)?.remove();
  const el = make('div', `message ${tone}`);
  if (key) el.dataset.key = key;
  let timer = null;
  const close = () => {
    clearTimeout(timer);
    el.remove();
  };

  el.append(make('div', 'message-title', title));
  if (detail) el.append(make('div', 'message-detail', detail));
  if (actions.length) {
    const row = make('div', 'message-buttons');
    for (const { label, onClick, keepOpen } of actions) {
      const button = make('button', 'message-action', label);
      button.addEventListener('click', () => {
        if (!keepOpen) close();
        onClick?.();
      });
      row.append(button);
    }
    el.append(row);
  }
  const x = make('button', 'message-close', '✕');
  x.title = 'Close';
  x.addEventListener('click', close);
  el.append(x);

  root.append(el);
  if (timeoutMs) timer = setTimeout(close, timeoutMs);
  return { close };
}

export function closeMessage(key) {
  document.querySelector(`#messages [data-key="${key}"]`)?.remove();
}
