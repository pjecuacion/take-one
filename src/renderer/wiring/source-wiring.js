// Connects the Record source (Camera / Screen + camera / Screen only) to the picker, the screen
// session, the camera and the compositor.
import { createScreenSession } from '../media/screen-session.js';
import { closeMessage, showMessage } from '../ui/messages.js';
import { createScreenPicker } from '../ui/screen-picker.js';
import { mountSourcePanel } from '../ui/source-panel.js';

const isScreenMode = (source) => source !== 'camera';

async function findSource(saved) {
  if (!saved.id && !saved.name) return null;
  const sources = await window.takeOne.screen.list().catch(() => []);
  return sources.find((s) => s.id === saved.id) ?? sources.find((s) => s.name === saved.name) ?? null;
}

/** isRecording() comes from the record controller, which deals with a screen ending mid-take. */
export function wireSource({ state, compositor, session, isRecording }) {
  let picker = null;
  const ask = (title, detail) => showMessage({
    title, detail, tone: 'info', key: 'screen', actions: [{ label: 'Choose…', onClick: () => picker.open() }],
  });
  const screen = createScreenSession({
    onChange: () => compositor.setScreen(screen.videoTrack()),
    onEnded: () => {
      compositor.setScreen(null);
      if (!isRecording()) ask('The screen or window you chose went away', 'Choose another one to record.');
    },
  });

  async function openSaved() {
    const s = state.get();
    if (!isScreenMode(s.source)) return screen.close();
    const source = await findSource(s.screen);
    if (!source) {
      screen.close();
      return ask('Choose what to record', 'Pick a whole screen or one window.');
    }
    try {
      await screen.open(source, s.screen.sound);
      closeMessage('screen');
    } catch (err) {
      showMessage({ title: "Couldn't start recording the screen", detail: err.message, tone: 'error', key: 'screen' });
    }
    return undefined;
  }

  picker = createScreenPicker({
    onPick: (source) => state.update((s) => ({ ...s, screen: { ...s.screen, id: source.id, name: source.name } })),
  });
  const panel = mountSourcePanel(state, { onChooseScreen: () => picker.open() });

  const apply = (s) => {
    session.setCameraWanted(s.source !== 'screen'); // Screen only: camera off
    window.takeOne.app.hideFromCapture(isScreenMode(s.source)); // never record ourselves
  };
  let last = state.get();
  state.subscribe((s) => {
    const changed = s.source !== last.source || s.screen.id !== last.screen.id || s.screen.sound !== last.screen.sound;
    if (!changed) return;
    const firstTime = isScreenMode(s.source) && !isScreenMode(last.source) && !s.screen.id;
    last = s;
    apply(s);
    if (firstTime) picker.open();
    else openSaved();
  });
  apply(state.get());

  return {
    screen,
    chooseScreen: () => picker.open(),
    start: openSaved,
    setLocked: (on) => panel.setLocked(on),
  };
}
