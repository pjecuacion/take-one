// Zoom to the mouse: connects the button, its key (Ctrl+Alt+Z) and the mouse position to the drawing. Being
// zoomed in isn't saved: Take One always starts with the whole screen.
import { isJustYou } from '../../shared/settings-layout.js';
import { createScreenZoom } from '../scene/screen-zoom.js';
import { mountFixedKey } from '../ui/key-field.js';
import { mountZoomPanel } from '../ui/zoom-panel.js';

export function wireZoom({ state, keys }) {
  const api = window.takeOne.zoom;
  const step = createScreenZoom();
  let target = null; // the open screen or window: { id, kind, displayId }
  let on = false;
  let started = false; // on, and the mouse position is in, so the zoom starts at the right spot
  let mouse = null;
  let forced = null; // tests only
  let shown = null;

  const why = () => {
    if (!target) return 'none';
    if (target.kind !== 'screen') return 'window';
    return isJustYou(state.get()) ? 'hidden' : 'ready';
  };
  const render = () => panel({ on, amount: state.get().screen.zoom, why: why() });

  function set(next) {
    if (next === on || (next && why() !== 'ready')) return;
    on = next;
    if (!on) started = false;
    api.watch(on ? target.displayId : null).then((at) => {
      if (!on || started) return;
      mouse = forced ?? at;
      started = true;
    });
    render();
  }

  const panel = mountZoomPanel({
    onToggle: () => set(!on),
    onAmount: (zoom) => state.update((s) => ({ ...s, screen: { ...s.screen, zoom } })),
  });
  keys.handle('zoom', () => set(!on));
  mountFixedKey({ state, keys, action: 'zoom' });
  api.onMouse((at) => { if (!forced) mouse = at; });
  state.subscribe(() => {
    if (why() !== 'ready') set(false);
    render();
  });
  render();

  return {
    /** The screen or window that is open now, or null. */
    setTarget(next) {
      if (next?.id !== target?.id) set(false);
      target = next;
      keys.setUsable(['zoom'], target?.kind === 'screen');
      render();
    },
    /** For the drawing: the zoom to show in this frame, or null. */
    view(timeMs) {
      shown = step({ amount: started ? state.get().screen.zoom : 1, mouse }, timeMs);
      return shown;
    },
    shown: () => shown,
    forceMouse(at) {
      forced = at;
      mouse = at;
    },
  };
}
