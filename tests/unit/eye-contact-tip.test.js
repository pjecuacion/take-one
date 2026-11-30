/*
 * Purpose: the eye contact tip under the Camera dropdown (R76).
 * Expected: no tip on a PC without the NVIDIA Broadcast camera; with it, a tip that names the
 *   camera to pick; once it's picked, a tip that says to switch on Eye Contact in NVIDIA Broadcast.
 * Related bug/lesson: none (0.10.0 eye contact tip).
 * Preconditions: none (pure function).
 */
import { describe, expect, it } from 'vitest';
import { eyeContactTip } from '../../src/renderer/ui/eye-contact-tip.js';

const webcam = { id: 'a', label: 'Anker PowerConf C200 (291a:3369)' };
const broadcast = { id: 'b', label: 'Camera (NVIDIA Broadcast)' };

describe('eyeContactTip', () => {
  it('says nothing without the NVIDIA Broadcast camera', () => {
    expect(eyeContactTip([webcam], 'a')).toBe('');
    expect(eyeContactTip([], '')).toBe('');
  });

  it('names the camera to pick while another camera is chosen', () => {
    const tip = eyeContactTip([webcam, broadcast], 'a');
    expect(tip).toContain('“Camera (NVIDIA Broadcast)”');
    expect(tip).toContain('Eye Contact');
  });

  it('changes once the NVIDIA Broadcast camera is chosen', () => {
    const tip = eyeContactTip([webcam, broadcast], 'b');
    expect(tip).toMatch(/^Eye contact:/);
    expect(tip).not.toContain('pick');
  });

  it('finds the camera whatever the letter case, and copes with a missing name', () => {
    const odd = [{ id: 'x' }, { id: 'c', label: 'camera (nvidia broadcast)' }];
    expect(eyeContactTip(odd, 'x')).toContain('“camera (nvidia broadcast)”');
  });
});
