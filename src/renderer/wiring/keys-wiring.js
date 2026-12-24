// The keys that work from any app: asks Windows for the ones that can be used right now, passes each
// press on, and listens while you choose a new key.
import { keyFromEvent, keyLabel } from '../../shared/key-names.js';
import { keysInUse } from '../../shared/settings-scenes.js';
import { closeMessage, showMessage } from '../ui/messages.js';

function tell(taken) {
  if (!taken.length) return closeMessage('keys');
  const names = taken.map(keyLabel);
  return showMessage({
    title: `${names.join(' and ')} ${names.length > 1 ? 'are' : 'is'} used by another app`, key: 'keys', tone: 'warn',
    detail: 'Use the buttons in Take One instead, or choose another key.',
  });
}

/** Make this before anything else that listens for keys, so F9 can't start a take while choosing. */
export function wireKeys({ state, api = window.takeOne.keys }) {
  const usable = new Set(); // actions that can be used right now; scenes always can
  const handlers = new Map();
  let choosing = null; // { done }: a key is being chosen
  let asked = '[]';

  async function refresh() {
    const wanted = choosing ? [] : keysInUse(state.get())
      .filter(({ action }) => usable.has(action) || action.startsWith('scene:'))
      .map(({ action, key }) => ({ action, key }));
    const text = JSON.stringify(wanted);
    if (text === asked) return;
    asked = text;
    const taken = await api.hold(wanted);
    if (text === asked && !choosing) tell(taken); // not changed again meanwhile
  }

  function finish(result) {
    const { done } = choosing;
    choosing = null;
    done(result);
    refresh();
  }

  window.addEventListener('keydown', (event) => {
    if (!choosing) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Escape') finish(undefined);
    else if (event.key === 'Backspace' || event.key === 'Delete') finish(null);
    else if (!event.repeat && keyFromEvent(event)) finish(keyFromEvent(event));
  }, true);
  window.addEventListener('blur', () => { if (choosing) finish(undefined); });
  state.subscribe(refresh);
  api.onPress((action) => {
    const [name, id] = action.split(':');
    handlers.get(name)?.(id);
  });

  return {
    /** name: an action, or 'scene' (gets the scene's id). */
    handle(name, fn) { handlers.set(name, fn); },
    setUsable(actions, on) {
      for (const action of actions) usable[on ? 'add' : 'delete'](action);
      refresh();
    },
    /** The next key pressed: a key, null for "no key" (Backspace), undefined when cancelled. */
    choose() {
      if (choosing) finish(undefined);
      return new Promise((done) => {
        choosing = { done };
        refresh();
      });
    },
    cancel() { if (choosing) finish(undefined); },
  };
}
