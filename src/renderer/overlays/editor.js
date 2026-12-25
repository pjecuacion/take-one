// Mouse and keyboard editing on the preview: select, drag, resize, nudge, delete, undo.
import { dragPatch } from './drag.js';
import { canvasScale, clampOnCanvas, hitHandle, hitTest, moveBy, toCanvasPoint } from './geometry.js';
import { keyToCommand } from './keys.js';

const HANDLE_GRAB_PX = 9;
const CURSORS = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', p1: 'crosshair', p2: 'crosshair' };

/**
 * getItems(): what can be clicked, back to front (the camera bubble first, then the overlays).
 * inside: moves your own picture in its box (see spot-drag.js): in Side by side with a plain drag, in
 * the bubble with Ctrl held, because a plain drag moves the bubble itself. Ctrl + the wheel zooms it.
 */
export function attachEditor(editCanvas, { actions, getScene, getItems = () => getScene().overlays, inside }) {
  let drag = null;
  const out = () => getScene().out;
  const rect = () => editCanvas.getBoundingClientRect();
  const toCanvas = (e) => toCanvasPoint({ x: e.clientX, y: e.clientY }, rect(), out());
  const grab = () => HANDLE_GRAB_PX * canvasScale(rect(), out());

  function pointAt(e) {
    const p = toCanvas(e);
    const selected = actions.selected();
    const handle = selected && hitHandle(selected, p, grab());
    return { p, selected, handle, hitId: handle ? selected.id : hitTest(getItems(), p) };
  }

  const movesInside = (e, handle, hitId) => !hitId || (e.ctrlKey && !handle && hitId === 'camera');

  function onDown(e) {
    if (e.button !== 0) return;
    const { p, selected, handle, hitId } = pointAt(e);
    actions.select(hitId);
    if (movesInside(e, handle, hitId)) {
      if (inside.start(p)) editCanvas.setPointerCapture(e.pointerId);
      return;
    }
    const orig = handle ? selected : getItems().find((o) => o.id === hitId);
    drag = { mode: handle ? 'resize' : 'move', handle, start: p, orig, moved: false };
    editCanvas.setPointerCapture(e.pointerId);
  }

  function hover(e) {
    const { p, handle, hitId } = pointAt(e);
    if (handle) return CURSORS[handle];
    if (!movesInside(e, handle, hitId)) return 'move';
    return inside.hits(p) ? 'grab' : 'default';
  }

  function onMove(e) {
    if (inside.dragging()) {
      editCanvas.style.cursor = 'grabbing';
      inside.move(toCanvas(e));
      return;
    }
    if (!drag) {
      editCanvas.style.cursor = hover(e);
      return;
    }
    const p = toCanvas(e);
    const isBubble = drag.orig.id === 'camera';
    if (!drag.moved) {
      if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) < 2) return;
      if (!isBubble) actions.checkpoint(); // the bubble has no undo steps (BUG-020)
      drag.moved = true;
    }
    const short = Math.min(out().w, out().h);
    const limits = isBubble ? { min: 0.15 * short, max: short } : {}; // BUG-018
    actions.update(drag.orig.id, dragPatch(drag, p, { shift: e.shiftKey, limits }), { record: false });
  }

  function onUp() {
    inside.end();
    const o = drag?.moved ? actions.selected() : null;
    if (o) actions.update(o.id, clampOnCanvas(o, out()), { record: false });
    drag = null;
  }

  function onWheel(e) {
    if (!e.ctrlKey) return;
    e.preventDefault();
    inside.zoom(toCanvas(e), e.deltaY);
  }

  function onKey(e) {
    const command = keyToCommand({
      key: e.key, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, targetTag: e.target.tagName, targetType: e.target.type,
    });
    if (!command) return;
    const selected = actions.selected();
    const needsSelection = !['undo', 'redo'].includes(command.type);
    if (needsSelection && !selected) return;
    e.preventDefault();
    if (command.type === 'undo') actions.undo();
    else if (command.type === 'redo') actions.redo();
    else if (command.type === 'deselect') actions.select(null);
    else if (command.type === 'remove') actions.remove(selected.id);
    else if (command.type === 'duplicate') actions.duplicate(selected.id);
    else actions.update(selected.id, clampOnCanvas(moveBy(selected, command.dx, command.dy), out()));
  }

  editCanvas.addEventListener('pointerdown', onDown);
  editCanvas.addEventListener('pointermove', onMove);
  editCanvas.addEventListener('pointerup', onUp);
  editCanvas.addEventListener('pointercancel', onUp);
  editCanvas.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKey);
  return {
    detach() {
      window.removeEventListener('keydown', onKey);
      editCanvas.removeEventListener('pointerdown', onDown);
      editCanvas.removeEventListener('pointermove', onMove);
      editCanvas.removeEventListener('pointerup', onUp);
      editCanvas.removeEventListener('pointercancel', onUp);
      editCanvas.removeEventListener('wheel', onWheel);
    },
  };
}
