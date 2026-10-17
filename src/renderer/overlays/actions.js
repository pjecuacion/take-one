// Overlay commands on the current format's list, with undo. The selection lives here too.
import { OUTPUT_SIZES } from '../scene/camera-fit.js';
import { layoutText } from '../scene/draw-text.js';
import {
  addOverlay, createOverlay, duplicateOverlay, moveLayer, nextOverlayNumber, removeOverlay, toggleVisible,
} from './model.js';

export function createOverlayActions({ state, history, measure, onSelect = () => {} }) {
  let selected = null;
  let lastFormat = state.get().format;
  const list = () => state.get().overlays[state.get().format];
  const out = () => OUTPUT_SIZES[state.get().format];
  const fitText = (o) => {
    if (o.type !== 'text') return o;
    const { w, h } = layoutText(o, measure);
    return { ...o, w, h };
  };

  function select(id) {
    if (selected === id) return;
    selected = id;
    onSelect(id);
  }

  function setList(next, { record = true } = {}) {
    const current = list();
    if (next === current) return;
    if (record) history.push(current);
    state.update((s) => ({ ...s, overlays: { ...s.overlays, [s.format]: next } }));
  }

  function restore(snapshot) {
    if (!snapshot) return;
    setList(snapshot, { record: false });
    if (!snapshot.some((o) => o.id === selected)) select(null);
  }

  // Each format has its own overlays, undo steps and selection.
  state.subscribe((s) => {
    if (s.format === lastFormat) return;
    lastFormat = s.format;
    history.clear();
    select(null);
  });

  return {
    list,
    selectedId: () => selected,
    selected: () => list().find((o) => o.id === selected) ?? null,
    select,
    checkpoint: () => history.push(list()),
    add(type, extra = {}) {
      const { overlays } = state.get();
      const n = nextOverlayNumber([overlays.landscape, overlays.portrait]);
      let o = fitText(createOverlay(type, out(), n, extra));
      if (type === 'text') o = { ...o, x: (out().w - o.w) / 2, y: (out().h - o.h) / 2 };
      setList(addOverlay(list(), o));
      select(o.id);
      return o;
    },
    update(id, patch, { record = true } = {}) {
      if (!list().some((o) => o.id === id)) return;
      setList(list().map((o) => (o.id === id ? fitText({ ...o, ...patch }) : o)), { record });
    },
    remove(id) {
      setList(removeOverlay(list(), id));
      if (selected === id) select(null);
    },
    move: (id, dir) => setList(moveLayer(list(), id, dir)),
    toggle: (id) => setList(toggleVisible(list(), id)),
    duplicate(id) {
      const { overlays } = state.get();
      const newId = `ov_${nextOverlayNumber([overlays.landscape, overlays.portrait])}`;
      setList(duplicateOverlay(list(), id, newId));
      select(newId);
    },
    undo: () => restore(history.undo(list())),
    redo: () => restore(history.redo(list())),
  };
}
