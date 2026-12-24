// The colour filter picker: a button with the current look, groups, and a small picture of you with
// each look in the open group. The star keeps a look under Favourites.
import { THUMB } from '../look-gl/look-thumbs.js';
import { filterGroups, filterName, groupOf, NO_FILTER } from './filter-options.js';

const make = (tag, props, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
};

export function mountLookTiles({ toggle, chips, grid }, { thumbs, onPick, onStar }) {
  let look = null;
  let open = false;
  let group = null;
  let shownKey = null;

  function tile({ value, label }) {
    const canvas = make('canvas', { width: THUMB.w, height: THUMB.h });
    const pick = make('button', { className: 'look-pick', title: label }, canvas, make('span', { textContent: label }));
    pick.addEventListener('click', () => onPick(value));
    const el = make('div', { className: 'look-tile' }, pick);
    el.dataset.filter = value;
    if (value !== NO_FILTER.value) {
      const star = make('button', { className: 'look-star', textContent: '★' });
      star.addEventListener('click', () => onStar(value));
      el.append(star);
    }
    return el;
  }

  function chip({ key, label }) {
    const el = make('button', { className: 'chip', textContent: label });
    el.dataset.group = key;
    el.addEventListener('click', () => {
      group = key;
      render(look);
    });
    return el;
  }

  /** New tiles only when the group or what's in it changed, so a click never makes them flicker. */
  function rebuild(groups, fresh) {
    const options = [NO_FILTER, ...groups.find((g) => g.key === group).options];
    const key = JSON.stringify([group, options, groups.map((g) => g.key)]);
    if (key === shownKey && !fresh) return;
    shownKey = key;
    chips.replaceChildren(...groups.map(chip));
    grid.replaceChildren(...options.map(tile));
    thumbs.draw([...grid.children].map((el) => ({ filter: el.dataset.filter, canvas: el.querySelector('canvas') })), { fresh });
  }

  function mark() {
    for (const el of chips.children) el.classList.toggle('active', el.dataset.group === group);
    for (const el of grid.children) {
      const on = el.dataset.filter === look.filter;
      const starred = look.favourites.includes(el.dataset.filter);
      el.classList.toggle('active', on);
      el.classList.toggle('starred', starred);
      el.querySelector('.look-pick').setAttribute('aria-pressed', String(on));
      const star = el.querySelector('.look-star');
      if (star) star.title = starred ? 'Take out of Favourites' : 'Add to Favourites';
    }
  }

  function render(next, fresh = false) {
    look = next;
    toggle.textContent = filterName(look.filter, look.luts);
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    chips.hidden = !open;
    grid.hidden = !open;
    if (!open) return;
    const groups = filterGroups(look);
    if (!groups.some((g) => g.key === group)) group = groupOf(look.filter, groups);
    rebuild(groups, fresh);
    mark();
  }

  toggle.addEventListener('click', () => {
    open = !open;
    if (open) group = null; // start at the group your look is in
    else thumbs.stop();
    render(look, open);
  });
  return { render };
}
