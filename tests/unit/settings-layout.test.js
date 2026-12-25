/*
 * Purpose: the Layout settings (R82-R85): bubble or side by side, sides, and what's behind.
 * Expected: old settings load as Bubble; bad values are repaired; side by side is only in effect in
 *   Screen + camera at 16:9.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import { canSideBySide, defaultLayout, isSideBySide, normalizeLayout } from '../../src/shared/settings-layout.js';
import { defaultSettings, normalizeSettings } from '../../src/shared/settings-schema.js';

const on = (changes = {}) => ({
  ...defaultSettings('x'), source: 'screen+camera', layout: { ...defaultLayout(), mode: 'side' }, ...changes,
});

describe('settings', () => {
  it('settings saved before 0.12 load as Bubble, so nothing changes by surprise', () => {
    expect(normalizeSettings({ source: 'screen+camera' }, 'x').layout).toEqual(defaultLayout());
    expect(defaultLayout().mode).toBe('bubble');
  });
  it('repairs bad values', () => {
    const bad = { mode: 'grid', cameraSide: 'top', behind: 1, motion: 'x', colour: 'red', speed: 9, strength: -3, picture: 4, transition: 'spin' };
    expect(normalizeLayout(bad)).toEqual({ ...defaultLayout(), speed: 1, strength: 0 });
    expect(normalizeLayout('no')).toEqual(defaultLayout());
  });
  it('keeps good values', () => {
    const good = { mode: 'side', cameraSide: 'left', behind: 'picture', motion: 'waves', colour: '#112233', speed: 0, strength: 0.9, picture: 'app://a.png', transition: 'fade', spot: { x: 0.5, y: -0.2, zoom: 1.5 } };
    expect(normalizeSettings({ layout: good }, 'x').layout).toEqual(good);
  });
});

describe('when side by side is in effect', () => {
  it('Screen + camera at 16:9', () => expect(isSideBySide(on())).toBe(true));
  it('not in the other shapes or sources', () => {
    for (const format of ['portrait', 'square', 'feed']) expect(isSideBySide(on({ format }))).toBe(false);
    for (const source of ['camera', 'screen']) expect(isSideBySide(on({ source }))).toBe(false);
  });
  it('possible, but not on, with Bubble', () => {
    const s = on({ layout: defaultLayout() });
    expect([canSideBySide(s), isSideBySide(s)]).toEqual([true, false]);
  });
});
