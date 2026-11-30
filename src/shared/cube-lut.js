// Reads 3D LUT files in the .cube format (the kind CapCut, Premiere, Resolve and LUT packs use).
// The result is what the graphics card needs: a size N, the input range, and N³ RGB triples with
// red changing fastest, then green, then blue (the .cube order).

export const MIN_SIZE = 2;
export const MAX_SIZE = 65;
export const MAX_BYTES = 20 * 1024 * 1024; // a 65³ cube is about 7 MB of text

const fail = (why) => {
  throw new Error(why);
};

function numbers(parts, count, line) {
  const values = parts.slice(0, count).map(Number);
  if (parts.length !== count || values.some((v) => !Number.isFinite(v))) fail(`Line ${line} isn't ${count} numbers.`);
  return values;
}

function readHeader(state, key, rest, line) {
  if (key === 'TITLE') state.title = rest.join(' ').replace(/^"|"$/g, '');
  else if (key === 'LUT_1D_SIZE') fail('This is a 1D LUT. Take One uses 3D LUTs (LUT_3D_SIZE).');
  else if (key === 'LUT_3D_SIZE') {
    const [n] = numbers(rest, 1, line);
    if (!Number.isInteger(n) || n < MIN_SIZE || n > MAX_SIZE) fail(`The LUT size must be ${MIN_SIZE} to ${MAX_SIZE}.`);
    state.size = n;
  } else if (key === 'DOMAIN_MIN') state.domainMin = numbers(rest, 3, line);
  else if (key === 'DOMAIN_MAX') state.domainMax = numbers(rest, 3, line);
  else if (key === 'LUT_3D_INPUT_RANGE') {
    const [lo, hi] = numbers(rest, 2, line);
    state.domainMin = [lo, lo, lo];
    state.domainMax = [hi, hi, hi];
  }
  // Other keywords (LUT_IN_VIDEO_RANGE, comments from some tools…) are ignored.
}

/** Parse .cube text → { title, size, domainMin, domainMax, data: Float32Array(size³ × 3) }. */
export function parseCube(text) {
  if (typeof text !== 'string' || !text.trim()) fail('The file is empty.');
  if (text.length > MAX_BYTES) fail('The file is too big for a LUT.');
  const state = { title: '', size: 0, domainMin: [0, 0, 0], domainMax: [1, 1, 1] };
  let data = null;
  let filled = 0;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].replace(/#.*/, '').trim();
    if (!line) continue;
    const parts = line.split(/\s+/);
    if (/^[A-Z_0-9]+$/.test(parts[0]) && /[A-Z]/.test(parts[0])) {
      if (data) fail(`Line ${i + 1}: settings must come before the colour numbers.`);
      readHeader(state, parts[0], parts.slice(1), i + 1);
      continue;
    }
    if (!state.size) fail('The file has no LUT_3D_SIZE line, so it isn\'t a 3D .cube LUT.');
    data ??= new Float32Array(state.size ** 3 * 3);
    if (filled >= data.length) fail('The file has more colour lines than its size says.');
    data.set(numbers(parts, 3, i + 1), filled);
    filled += 3;
  }
  if (!state.size) fail('The file has no LUT_3D_SIZE line, so it isn\'t a 3D .cube LUT.');
  if (filled !== state.size ** 3 * 3) fail(`The file should have ${state.size ** 3} colour lines but has ${filled / 3}.`);
  if (state.domainMin.some((lo, k) => lo >= state.domainMax[k])) fail('DOMAIN_MIN must be below DOMAIN_MAX.');
  return { ...state, data };
}

/** Write a LUT back as .cube text (used for tests and for baking built-in looks). */
export function formatCube({ title = '', size, data }) {
  const rows = [];
  if (title) rows.push(`TITLE "${title}"`);
  rows.push(`LUT_3D_SIZE ${size}`);
  for (let i = 0; i < data.length; i += 3) rows.push(`${data[i].toFixed(6)} ${data[i + 1].toFixed(6)} ${data[i + 2].toFixed(6)}`);
  return `${rows.join('\n')}\n`;
}

/** Look up one colour (0…1 each) with trilinear blending, the same way the graphics card does. */
export function sampleLut({ size, data, domainMin = [0, 0, 0], domainMax = [1, 1, 1] }, rgb) {
  const at = (r, g, b) => 3 * (r + size * (g + size * b));
  const pos = rgb.map((v, k) => {
    const t = (v - domainMin[k]) / (domainMax[k] - domainMin[k]);
    return Math.min(1, Math.max(0, t)) * (size - 1);
  });
  const lo = pos.map((p) => Math.min(size - 2, Math.floor(p)));
  const f = pos.map((p, k) => p - lo[k]);
  const out = [0, 0, 0];
  for (let corner = 0; corner < 8; corner += 1) {
    const d = [corner & 1, (corner >> 1) & 1, (corner >> 2) & 1];
    const w = d.reduce((acc, bit, k) => acc * (bit ? f[k] : 1 - f[k]), 1);
    if (!w) continue;
    const i = at(lo[0] + d[0], lo[1] + d[1], lo[2] + d[2]);
    for (let c = 0; c < 3; c += 1) out[c] += w * data[i + c];
  }
  return out;
}
