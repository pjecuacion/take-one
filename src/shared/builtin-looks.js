// Take One's own colour looks. Their moods follow the filters Prince likes on his Galaxy S26
// Ultra (soft film, muted, clear, vivid, cool, natural, warm film, glow, two black-and-whites)
// and its Cine LUT styles (teal & orange, pastel, cosy, gritty). They are our own recipes, not
// Samsung's files. Each recipe is baked into a 33³ LUT, the same kind as a .cube file.
import { contrast, fade, gamma, mono, pipe, saturation, splitTone, tint, warmth } from './colour-ops.js';

export const LUT_SIZE = 33;

export const BUILTIN_LOOKS = [
  { id: 'soft-film', group: 'everyday', name: 'Soft film', recipe: (c) => pipe(c, [contrast, -0.22], [saturation, 0.8], [fade, 0.05, 0.03], [warmth, 0.1]) },
  { id: 'muted', group: 'everyday', name: 'Muted', recipe: (c) => pipe(c, [saturation, 0.6], [contrast, -0.08], [fade, 0.04, 0.02], [warmth, 0.05]) },
  { id: 'clear', group: 'everyday', name: 'Clear', recipe: (c) => pipe(c, [gamma, 1.12], [contrast, 0.1], [saturation, 1.06], [warmth, -0.06]) },
  { id: 'vivid', group: 'everyday', name: 'Vivid', recipe: (c) => pipe(c, [saturation, 1.22], [contrast, 0.3], [warmth, -0.08]) },
  { id: 'cool', group: 'everyday', name: 'Cool', recipe: (c) => pipe(c, [warmth, -0.6], [contrast, 0.15], [saturation, 0.9], [splitTone, [-0.02, 0, 0.03], [0, 0, 0]]) },
  { id: 'natural', group: 'everyday', name: 'Natural', recipe: (c) => pipe(c, [saturation, 1.05], [contrast, 0.08]) },
  { id: 'warm-film', group: 'everyday', name: 'Warm film', recipe: (c) => pipe(c, [warmth, 1], [saturation, 0.92], [contrast, 0.08], [splitTone, [-0.01, 0.01, -0.01], [0.04, 0.015, -0.04]], [fade, 0.05, 0.03]) },
  { id: 'glow', group: 'everyday', name: 'Glow', recipe: (c) => pipe(c, [gamma, 1.08], [contrast, -0.05], [warmth, 0.15], [saturation, 1.1], [fade, 0.03]) },
  { id: 'mono-soft', group: 'everyday', name: 'Soft black & white', recipe: (c) => pipe(c, [mono], [contrast, -0.1], [fade, 0.05, 0.03]) },
  { id: 'mono-film', group: 'everyday', name: 'Film black & white', recipe: (c) => pipe(c, [mono], [contrast, 0.35], [gamma, 0.92]) },
  { id: 'teal-orange', group: 'cinema', name: 'Teal & orange', recipe: (c) => pipe(c, [splitTone, [-0.05, 0.02, 0.06], [0.05, 0.01, -0.05]], [contrast, 0.2], [saturation, 1.05]) },
  { id: 'pastel', group: 'cinema', name: 'Pastel', recipe: (c) => pipe(c, [contrast, -0.35], [fade, 0.08, 0.02], [saturation, 0.75], [tint, 0.4], [gamma, 1.05]) },
  { id: 'cosy', group: 'cinema', name: 'Cosy', recipe: (c) => pipe(c, [warmth, 0.45], [contrast, -0.1], [saturation, 0.95], [gamma, 1.03]) },
  { id: 'gritty', group: 'cinema', name: 'Gritty', recipe: (c) => pipe(c, [saturation, 0.55], [contrast, 0.45], [warmth, -0.15], [tint, -0.4]) },
];

export const BUILTIN_LOOK_IDS = BUILTIN_LOOKS.map((l) => l.id);
export const builtinLook = (id) => BUILTIN_LOOKS.find((l) => l.id === id) ?? null;

/** Bake a recipe into a LUT: { size, data } with red changing fastest, like a .cube file. */
export function bakeRecipe(recipe, size = LUT_SIZE) {
  const data = new Float32Array(size ** 3 * 3);
  let i = 0;
  for (let b = 0; b < size; b += 1) {
    for (let g = 0; g < size; g += 1) {
      for (let r = 0; r < size; r += 1) {
        data.set(recipe([r / (size - 1), g / (size - 1), b / (size - 1)]), i);
        i += 3;
      }
    }
  }
  return { size, data, domainMin: [0, 0, 0], domainMax: [1, 1, 1] };
}

/** A built-in look as a LUT, or null for an unknown id. */
export function bakeLook(id, size = LUT_SIZE) {
  const look = builtinLook(id);
  return look ? { title: look.name, ...bakeRecipe(look.recipe, size) } : null;
}
