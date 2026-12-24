// Take One's own colour looks, in groups (one file each in looks/). They are our own recipes, not
// copies of Samsung's or CapCut's files. Each is baked into a 33³ LUT, the same kind as a .cube file.
import { pipe } from './colour-ops.js';
import { CINEMA } from './looks/cinema.js';
import { EVERYDAY } from './looks/everyday.js';
import { FILM } from './looks/film.js';
import { MONO } from './looks/mono.js';
import { NATURE } from './looks/nature.js';
import { NIGHT } from './looks/night.js';
import { PORTRAIT } from './looks/portrait.js';
import { RETRO } from './looks/retro.js';

export const LUT_SIZE = 33;

/** The groups in the order they're shown. */
export const LOOK_GROUPS = [
  { key: 'cinema', label: 'Cinematic', looks: CINEMA },
  { key: 'film', label: 'Film', looks: FILM },
  { key: 'retro', label: 'Retro', looks: RETRO },
  { key: 'night', label: 'Night & city', looks: NIGHT },
  { key: 'portrait', label: 'Portrait', looks: PORTRAIT },
  { key: 'nature', label: 'Nature & travel', looks: NATURE },
  { key: 'everyday', label: 'Everyday', looks: EVERYDAY },
  { key: 'mono', label: 'Black & white', looks: MONO },
];

/** Every look: { id, name, group, recipe }. The id is saved in settings, so it never changes. */
export const BUILTIN_LOOKS = LOOK_GROUPS.flatMap(({ key, looks }) =>
  looks.map(({ id, name, steps }) => ({ id, name, group: key, recipe: (c) => pipe(c, ...steps) })));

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
