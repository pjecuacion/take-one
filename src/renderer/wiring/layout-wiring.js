// Connects the Layout panel and the keys Ctrl+Alt+J (just you, and back) and Ctrl+Alt+K (side by
// side or bubble), which work from any app and during a take.
import { canSideBySide } from '../../shared/settings-layout.js';
import { mountLayoutPanel } from '../ui/layout-panel.js';
import { closeMessage, showMessage } from '../ui/messages.js';
import { pickPicture } from './pick-picture.js';

const FIRST_SCREEN_LAYOUT = 'side'; // where Ctrl+Alt+J goes when no other layout was used yet

export function wireLayout({ state }) {
  mountLayoutPanel(state, { pickPicture });

  let before = FIRST_SCREEN_LAYOUT; // the last layout that showed the screen
  const remember = ({ layout }) => { if (layout.mode !== 'camera') before = layout.mode; };
  const nextMode = (action, mode) => {
    if (action === 'just-you') return mode === 'camera' ? before : 'camera';
    return mode === 'side' ? 'bubble' : 'side';
  };
  window.takeOne.layout.onKey((action) => state.update((s) => {
    if (!canSideBySide(s)) return s;
    return { ...s, layout: { ...s.layout, mode: nextMode(action, s.layout.mode) } };
  }));

  let wanted = null;
  async function holdKeys(s) {
    const on = canSideBySide(s);
    if (on === wanted) return;
    wanted = on;
    const taken = await window.takeOne.layout.holdKeys(on);
    if (on !== wanted) return; // changed again meanwhile
    if (!taken.length) {
      closeMessage('layout-key');
      return;
    }
    showMessage({
      title: `${taken.join(' and ')} ${taken.length > 1 ? 'are' : 'is'} used by another app`, key: 'layout-key', tone: 'warn',
      detail: 'Switch layouts with the buttons under Layout instead.',
    });
  }
  state.subscribe((s) => {
    remember(s);
    holdKeys(s);
  });
  remember(state.get());
  holdKeys(state.get());
}
