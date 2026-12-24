// A button that shows a key. Click it, then press the key you want instead.
import { isCommonKey, keyLabel, keyProblem } from '../../shared/key-names.js';
import { keysInUse } from '../../shared/settings-scenes.js';
import { showMessage } from './messages.js';

const say = (title, detail, tone) => showMessage({ title, detail, tone, key: 'key-choice', timeoutMs: 10_000 });

/** Why this action can't have the key, or null. */
function refusal(settings, action, key) {
  const owner = keysInUse(settings).find((k) => k.key === key && k.action !== action);
  return owner ? `"${owner.name}" already uses it.` : keyProblem(key);
}

/** The field in the page for one of the keys that aren't a scene's: #key-<action>. */
export function mountFixedKey({ state, keys, action }) {
  const button = document.querySelector(`#key-${action}`);
  const onKey = (key) => state.update((s) => ({ ...s, keys: { ...s.keys, [action]: key } }));
  state.subscribe(createKeyField({ state, keys, action, button, onKey }).render);
}

/** onKey(key) gets the new key, or null for none. */
export function createKeyField({ state, keys, action, onKey, button = document.createElement('button') }) {
  button.classList.add('key-field');
  button.title = 'Click, then press a new key. Backspace: no key. Esc: keep this one.';
  let choosing = false;

  function render() {
    const key = keysInUse(state.get()).find((k) => k.action === action)?.key;
    button.textContent = choosing ? 'Press a key…' : key ? keyLabel(key) : 'No key';
    button.classList.toggle('choosing', choosing);
  }

  button.addEventListener('click', async () => {
    if (choosing) return keys.cancel();
    const answer = keys.choose();
    choosing = true;
    render();
    const key = await answer;
    choosing = false;
    const why = key ? refusal(state.get(), action, key) : null;
    if (why) say(`${keyLabel(key)} can't be used`, why, 'warn');
    else if (key !== undefined) onKey(key);
    if (key && !why && isCommonKey(key)) {
      say(`${keyLabel(key)} is set`, 'It stops doing its usual job in your other apps while Take One is open.', 'info');
    }
    return render();
  });
  render();
  return { button, render };
}
