// Which settings each overlay type has, and how each kind of control is built.
export const FONTS = ['Segoe UI', 'Arial Black', 'Impact', 'Georgia', 'Consolas', 'Comic Sans MS'];

const opacity = ['opacity', 'range', 'Opacity', [0.05, 1, 0.05]];
const fill = ['fill', 'paint', 'Fill'];
const stroke = ['stroke', 'paint', 'Outline'];
const strokeWidth = ['strokeWidth', 'range', 'Outline width', [0, 60, 1]];
const corners = ['radius', 'range', 'Corners', [0, 200, 1]];
const shape = [fill, stroke, strokeWidth, opacity];

/** Switching a laser frame to Circle squares it up around its centre, so it's a true circle. */
export function laserShapePatch(value, o) {
  if (value !== 'circle') return { shape: value };
  const side = Math.min(o.w, o.h);
  return { shape: value, w: side, h: side, x: o.x + (o.w - side) / 2, y: o.y + (o.h - side) / 2 };
}

export const FIELDS = {
  text: [
    ['text', 'textarea', 'Text'], ['font', 'select', 'Font', FONTS.map((f) => [f, f])],
    ['size', 'range', 'Size', [16, 240, 1]], ['color', 'color', 'Colour'], ['bold', 'check', 'Bold'],
    ['outline', 'check', 'Black outline'], ['bg', 'check', 'Background bar'], ['bgColor', 'color', 'Bar colour'],
    ['bgOpacity', 'range', 'Bar opacity', [0, 1, 0.05]], ['bgRadius', 'range', 'Bar corners', [0, 80, 1]], opacity,
  ],
  box: [fill, stroke, strokeWidth, corners, opacity],
  ellipse: shape,
  triangle: shape,
  star: shape,
  arrow: [['color', 'color', 'Colour'], ['thickness', 'range', 'Thickness', [2, 60, 1]], opacity],
  image: [opacity],
  laser: [
    ['shape', 'select', 'Shape', [['rect', 'Rectangle'], ['circle', 'Circle']], laserShapePatch],
    ['style', 'select', 'Style', [['rainbow', 'Rainbow (RGB)'], ['neon', 'Neon pulse'], ['sweep', 'Light sweep']]],
    ['color', 'color', 'Colour'], ['thickness', 'range', 'Thickness', [2, 40, 1]], ['glow', 'range', 'Glow', [0, 2, 0.1]],
    ['speed', 'range', 'Speed', [0, 4, 0.1]], corners, opacity,
  ],
};

function makeInput(type) {
  const el = document.createElement('input');
  el.type = type;
  return el;
}

/** Colour + on/off switch; off stores null (no fill / no outline). */
function paintControl(key, current, { live, step, checkpoint }) {
  const row = document.createElement('div');
  row.className = 'paint';
  const on = makeInput('checkbox');
  const colour = makeInput('color');
  row.append(on, colour);
  let last = current()[key] || '#ffffff';
  on.addEventListener('change', () => {
    const extra = key === 'stroke' && on.checked && !current().strokeWidth ? { strokeWidth: 8 } : {};
    step({ [key]: on.checked ? last : null, ...extra });
  });
  colour.addEventListener('click', checkpoint);
  colour.addEventListener('input', () => {
    last = colour.value;
    live({ [key]: colour.value });
  });
  const sync = (v) => {
    on.checked = Boolean(v);
    colour.disabled = !v;
    if (v) colour.value = last = v;
  };
  return { control: row, sync };
}

function simpleControl(kind, key, opts, { live, step, checkpoint, toPatch, current }) {
  if (kind === 'textarea') {
    const c = document.createElement('textarea');
    c.addEventListener('focus', checkpoint);
    c.addEventListener('input', () => live({ [key]: c.value }));
    return { control: c, sync: (v) => { c.value = v; } };
  }
  if (kind === 'select') {
    const c = document.createElement('select');
    opts.forEach(([value, text]) => c.append(new Option(text, value)));
    c.addEventListener('change', () => step(toPatch ? toPatch(c.value, current()) : { [key]: c.value }));
    // Older overlays may lack the setting (e.g. a 0.1.1 laser has no shape): show the default (BUG-022).
    return { control: c, sync: (v) => { c.value = v ?? opts[0][0]; } };
  }
  if (kind === 'check') {
    const c = makeInput('checkbox');
    c.addEventListener('change', () => step({ [key]: c.checked }));
    return { control: c, sync: (v) => { c.checked = Boolean(v); } };
  }
  const c = makeInput(kind); // range or color: one undo step per drag
  if (kind === 'range') [c.min, c.max, c.step] = opts.map(String);
  c.addEventListener(kind === 'range' ? 'pointerdown' : 'click', checkpoint);
  c.addEventListener('input', () => live({ [key]: kind === 'range' ? Number(c.value) : c.value }));
  return { control: c, sync: (v) => { c.value = String(v); } };
}

export function buildField([key, kind, label, opts, toPatch], current, { change, checkpoint }) {
  const handlers = {
    live: (patch) => change(patch, { record: false }),
    step: (patch) => change(patch, { record: true }),
    checkpoint,
    toPatch,
    current,
  };
  const { control, sync } = kind === 'paint'
    ? paintControl(key, current, handlers)
    : simpleControl(kind, key, opts, handlers);
  const wrap = document.createElement('label');
  const caption = document.createElement('span');
  caption.textContent = label;
  wrap.className = kind === 'check' ? 'switch' : 'field';
  if (kind === 'check') wrap.append(control, caption);
  else wrap.append(caption, control);
  sync(current()[key]);
  return {
    el: wrap,
    // Don't overwrite a control while the user is typing or dragging in it.
    sync: (o) => { if (!wrap.contains(document.activeElement)) sync(o[key]); },
  };
}
