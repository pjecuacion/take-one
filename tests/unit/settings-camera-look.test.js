/*
 * Purpose: camera look settings start off and repair bad values (R77–R80).
 * Expected: defaults are all off; unknown levels, out-of-range sliders and filters that point to
 *   a missing LUT fall back; LUT lists keep valid unique ids only (at most 40) with a name; old
 *   settings files without cameraLook load with the defaults; "active" and "needs a face" are right.
 * Related bug/lesson: none.
 * Preconditions: none (pure functions).
 */
import { describe, expect, it } from 'vitest';
import {
  cameraLookActive, cameraLookNeedsFace, defaultCameraLook, lutFilter, lutIdOf, MAX_LUTS, normalizeCameraLook, normalizeLuts,
} from '../../src/shared/settings-camera-look.js';
import { defaultSettings, normalizeSettings } from '../../src/shared/settings-schema.js';

const ID = 'abcdef012345';

describe('camera look settings', () => {
  it('starts with everything off', () => {
    expect(defaultCameraLook()).toEqual({ softSkin: 'off', faceLight: 0, filter: 'none', filterStrength: 1, luts: [], favourites: [] });
    expect(defaultSettings('C:/v').cameraLook).toEqual(defaultCameraLook());
    expect(cameraLookActive(defaultCameraLook())).toBe(false);
  });

  it('an old settings file without cameraLook gets the defaults', () => {
    expect(normalizeSettings({ format: 'portrait' }, 'C:/v').cameraLook).toEqual(defaultCameraLook());
  });

  it('repairs bad values', () => {
    const look = normalizeCameraLook({ softSkin: 'max', faceLight: 3, filter: 'no-such-look', filterStrength: -1, luts: 'x', favourites: 'x' });
    expect(look).toEqual({ softSkin: 'off', faceLight: 1, filter: 'none', filterStrength: 0, luts: [], favourites: [] });
  });

  it('keeps a built-in filter and a LUT filter whose file is in the list', () => {
    expect(normalizeCameraLook({ filter: 'warm-film' }).filter).toBe('warm-film');
    const luts = [{ id: ID, name: 'Mine' }];
    expect(normalizeCameraLook({ filter: lutFilter(ID), luts }).filter).toBe(`lut:${ID}`);
    expect(normalizeCameraLook({ filter: lutFilter(ID), luts: [] }).filter).toBe('none');
    expect(lutIdOf(`lut:${ID}`)).toBe(ID);
    expect(lutIdOf('warm-film')).toBeNull();
  });

  it('favourites: only filters that exist, no repeats, in order (R92)', () => {
    const luts = [{ id: ID, name: 'Mine' }];
    const favourites = ['noir', lutFilter(ID), 'gone', 'noir', 7, 'cosy'];
    expect(normalizeCameraLook({ luts, favourites }).favourites).toEqual(['noir', lutFilter(ID), 'cosy']);
    expect(normalizeCameraLook({ favourites }).favourites).toEqual(['noir', 'cosy']);
  });

  it('LUT lists: valid unique ids, a name, at most 40', () => {
    const list = normalizeLuts([{ id: ID, name: '  Mine  ' }, { id: ID, name: 'again' }, { id: '../../x', name: 'bad' }, { id: 'abcdef012346' }, 'junk']);
    expect(list).toEqual([{ id: ID, name: 'Mine' }, { id: 'abcdef012346', name: 'My LUT' }]);
    const many = Array.from({ length: 50 }, (_, i) => ({ id: i.toString(16).padStart(12, '0'), name: `L${i}` }));
    expect(normalizeLuts(many)).toHaveLength(MAX_LUTS);
  });

  it('knows when the look is on and when it needs your face', () => {
    const d = defaultCameraLook();
    expect(cameraLookActive({ ...d, softSkin: 'light' })).toBe(true);
    expect(cameraLookActive({ ...d, filter: 'vivid', filterStrength: 0 })).toBe(false);
    expect(cameraLookActive({ ...d, filter: 'vivid' })).toBe(true);
    expect(cameraLookNeedsFace({ ...d, filter: 'vivid' })).toBe(false);
    expect(cameraLookNeedsFace({ ...d, faceLight: 0.2 })).toBe(true);
    expect(cameraLookNeedsFace({ ...d, softSkin: 'strong' })).toBe(true);
  });
});
