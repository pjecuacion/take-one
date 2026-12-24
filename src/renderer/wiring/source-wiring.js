// Connects the Record source (Camera / Screen + camera / Screen only) to the picker, the screen
// session, the camera and the compositor. The open screen follows the settings one request at a
// time (the newest wins), and never changes during a take (R47).
import { isScreenSource } from '../../shared/settings-source.js';
import { createScreenSession } from '../media/screen-session.js';
import { closeMessage, showMessage } from '../ui/messages.js';
import { createScreenPicker } from '../ui/screen-picker.js';
import { mountSourcePanel } from '../ui/source-panel.js';

async function findSource(saved) {
  if (!saved.id && !saved.name) return null;
  const sources = await window.takeOne.screen.list({ thumbnails: false }).catch(() => []);
  return sources.find((s) => s.id === saved.id) ?? sources.find((s) => s.name === saved.name) ?? null;
}

/** The settings that decide which screen is open; switching between the screen modes isn't one. */
const screenKey = (s) => (isScreenSource(s.source) ? `${s.screen.id}|${s.screen.sound}` : null);

const TRY_AGAIN = 'Another program may be using too much graphics memory. Close heavy ones (games, AI picture tools), then try again.';

/** onTarget({ id, kind, displayId }): the screen or window that is open now, or null. */
export function wireSource({ state, compositor, session, onTarget }) {
  let picker = null;
  let locked = false; // a take is on (countdown, recording or saving)
  let missed = false; // a change arrived during a take: catch up afterwards
  let requests = 0;
  let chosen = null; // what was opened last
  let pending = Promise.resolve();

  const choose = () => { if (!locked) picker.open(); };
  const ask = (title, detail) => showMessage({
    title, detail, tone: 'info', key: 'screen', actions: [{ label: 'Choose…', onClick: choose }],
  });
  const failed = (title, detail) => showMessage({
    title, detail, tone: 'error', key: 'screen', actions: [{ label: 'Try again', onClick: () => sync() }],
  });
  const refused = () => failed("Windows couldn't capture the screen", TRY_AGAIN);
  const screen = createScreenSession({
    onChange: () => {
      compositor.setScreen(screen.videoTrack());
      onTarget(screen.videoTrack() ? chosen : null);
    },
    onEnded: ({ atOnce }) => {
      compositor.setScreen(null);
      onTarget(null);
      if (atOnce && !locked) return refused();
      // during a take, the record controller stops it and says so
      if (!locked) ask('The screen or window you chose went away', 'Choose another one to record.');
      return undefined;
    },
  });

  async function open(mine) {
    const s = state.get();
    if (!isScreenSource(s.source)) return screen.close();
    const found = await findSource(s.screen);
    if (mine !== requests) return undefined; // a newer request took over (BUG-025)
    if (!found) {
      screen.close();
      return ask('Choose what to record', 'Pick a whole screen or one window.');
    }
    chosen = found;
    try {
      await screen.open(found, s.screen.sound);
      if (mine !== requests) return undefined;
      if (!screen.videoTrack()) refused();
      else closeMessage('screen'); // incl. an old "Choose what to record first"
    } catch (err) {
      if (mine !== requests) return undefined;
      failed("Couldn't start recording the screen", err.message);
    }
    return undefined;
  }

  /** Make the open screen match the settings. Not during a take: then it catches up after. */
  function sync() {
    if (locked) {
      missed = true;
      return;
    }
    requests += 1;
    pending = open(requests);
  }

  /** Resolves once the newest request is done, so a take never starts on a screen being replaced. */
  async function settled() {
    let current;
    do {
      current = pending;
      await current; // then check that nothing newer started meanwhile
    } while (current !== pending);
  }

  picker = createScreenPicker({
    onPick(source) {
      if (locked) return;
      const same = source.id === state.get().screen.id;
      state.update((s) => ({ ...s, screen: { ...s.screen, id: source.id, name: source.name } }));
      if (same && !screen.videoTrack()) sync(); // no setting changed, so reopen it here (BUG-027)
    },
  });
  const panel = mountSourcePanel(state, { onChooseScreen: choose });

  const apply = (s) => {
    session.setCameraWanted(s.source !== 'screen'); // Screen only: camera off
    window.takeOne.app.hideFromCapture(isScreenSource(s.source)); // never record ourselves
  };
  let last = state.get();
  state.subscribe((s) => {
    const prev = last;
    last = s;
    if (s.source !== prev.source) apply(s);
    if (screenKey(s) === screenKey(prev)) return;
    if (isScreenSource(s.source) && !isScreenSource(prev.source) && !s.screen.id) picker.open(); // first time
    else sync();
  });
  apply(state.get());

  return {
    screen,
    chooseScreen: choose,
    settled,
    start() {
      sync();
      return pending;
    },
    setLocked(on) {
      locked = on;
      panel.setLocked(on);
      if (on) picker.close(); // Record with the picker open (BUG-024)
      else if (missed) {
        missed = false;
        sync();
      }
    },
  };
}
