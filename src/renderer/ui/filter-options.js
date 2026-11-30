// The Colour filter list: None, the built-in looks in two groups, then your own LUT files.
import { BUILTIN_LOOKS } from '../../shared/builtin-looks.js';
import { lutFilter } from '../../shared/settings-camera-look.js';

const GROUPS = [
  { key: 'everyday', label: 'Everyday looks' },
  { key: 'cinema', label: 'Cinema looks' },
];

/** [{ label|null, options: [{ value, label }] }] for the <select>; groups with nothing are left out. */
export function filterOptions(luts) {
  const groups = [{ label: null, options: [{ value: 'none', label: 'None' }] }];
  for (const g of GROUPS) {
    groups.push({ label: g.label, options: BUILTIN_LOOKS.filter((l) => l.group === g.key).map((l) => ({ value: l.id, label: l.name })) });
  }
  if (luts.length) groups.push({ label: 'My LUT files', options: luts.map((l) => ({ value: lutFilter(l.id), label: l.name })) });
  return groups;
}

/** Fill a <select> with filterOptions(luts). */
export function fillFilterSelect(select, luts) {
  select.replaceChildren(...filterOptions(luts).map((g) => {
    const opts = g.options.map((o) => Object.assign(document.createElement('option'), { value: o.value, textContent: o.label }));
    if (!g.label) return opts;
    const group = document.createElement('optgroup');
    group.label = g.label;
    group.append(...opts);
    return [group];
  }).flat());
}
