// The groups of colour filters: your favourites, the built-in looks, then your own LUT files.
import { BUILTIN_LOOKS, LOOK_GROUPS } from '../../shared/builtin-looks.js';
import { lutFilter } from '../../shared/settings-camera-look.js';

export const NO_FILTER = { value: 'none', label: 'No filter' };

const builtin = ({ id, name }) => ({ value: id, label: name });
const own = ({ id, name }) => ({ value: lutFilter(id), label: name });

/** [{ key, label, options: [{ value, label }] }]; Favourites and My LUTs only when there are some. */
export function filterGroups({ luts, favourites }) {
  const groups = LOOK_GROUPS.map((g) => ({ key: g.key, label: g.label, options: g.looks.map(builtin) }));
  if (luts.length) groups.push({ key: 'mine', label: 'My LUTs', options: luts.map(own) });
  const all = groups.flatMap((g) => g.options);
  const stars = favourites.map((f) => all.find((o) => o.value === f)).filter(Boolean);
  return stars.length ? [{ key: 'favourites', label: '★ Favourites', options: stars }, ...groups] : groups;
}

/** The name to show for a filter. */
export function filterName(filter, luts) {
  return [NO_FILTER, ...BUILTIN_LOOKS.map(builtin), ...luts.map(own)].find((o) => o.value === filter)?.label ?? NO_FILTER.label;
}

/** The group to open first: the one your filter is in. */
export function groupOf(filter, groups) {
  const found = groups.find((g) => g.key !== 'favourites' && g.options.some((o) => o.value === filter));
  return (found ?? groups[0]).key;
}
