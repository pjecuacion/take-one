/*
 * Purpose: choosing devices, camera/mic constraints, and plain-English error messages.
 * Expected: saved id wins, then same name, else the first device (with a "fell back" flag);
 *   the mic's call filters are off unless noise reduction is on; errors map to the right fix.
 * Related bug/lesson: Review Focus 3 (saved device gone at startup).
 * Preconditions: none (pure functions).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { audioConstraints, describeMediaError, openCamera, pickDevice, videoConstraints } from '../../src/renderer/media/devices.js';

const cams = [{ id: 'a', label: 'Logitech BRIO' }, { id: 'b', label: 'OBS Virtual Camera' }];

describe('pickDevice', () => {
  it('exact id wins', () => expect(pickDevice(cams, { id: 'b', label: 'x' })).toEqual({ device: cams[1], fellBack: false }));
  it('same name counts as a match', () => {
    expect(pickDevice(cams, { id: 'gone', label: 'Logitech BRIO' })).toEqual({ device: cams[0], fellBack: false });
  });
  it('no match → first device, fellBack', () => {
    expect(pickDevice(cams, { id: 'gone', label: 'Old Cam' })).toEqual({ device: cams[0], fellBack: true });
  });
  it('nothing saved → first device, no note', () => expect(pickDevice(cams, null)).toEqual({ device: cams[0], fellBack: false }));
  it('empty saved ids count as nothing saved', () => expect(pickDevice(cams, { id: null, label: null }).fellBack).toBe(false));
  it('no devices → null', () => expect(pickDevice([], null).device).toBeNull());
});

describe('constraints', () => {
  it('call filters off by default', () => {
    expect(audioConstraints('m', false).audio).toMatchObject({ echoCancellation: false, autoGainControl: false, noiseSuppression: false });
  });
  it('noise switch only turns on suppression', () => {
    expect(audioConstraints('m', true).audio).toMatchObject({ echoCancellation: false, autoGainControl: false, noiseSuppression: true });
  });
  it('camera asks for 1080p30', () => {
    expect(videoConstraints('c').video).toMatchObject({
      deviceId: { exact: 'c' }, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30, max: 30 },
    });
  });
});

describe('4K (R132, R133)', () => {
  afterEach(() => vi.unstubAllGlobals());
  const stub = (...answers) => {
    const getUserMedia = vi.fn();
    answers.forEach((a) => (a instanceof Error ? getUserMedia.mockRejectedValueOnce(a) : getUserMedia.mockResolvedValueOnce(a)));
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    return getUserMedia;
  };
  const named = (name) => Object.assign(new Error(name), { name });

  it('asks for 4K, but never below 24 frames a second', () => {
    expect(videoConstraints('c', true).video).toMatchObject({
      width: { ideal: 3840 }, height: { ideal: 2160 }, frameRate: { ideal: 30, max: 30, min: 24 },
    });
    expect(videoConstraints('c').video.frameRate).not.toHaveProperty('min');
  });
  it('a camera too slow for that is opened the normal way', async () => {
    const ask = stub(named('OverconstrainedError'), 'stream');
    expect(await openCamera('c', true)).toBe('stream');
    expect(ask.mock.calls[1][0]).toEqual(videoConstraints('c'));
  });
  it('a busy camera is not asked twice', async () => {
    const ask = stub(named('NotReadableError'));
    await expect(openCamera('c', true)).rejects.toThrow('NotReadableError');
    expect(ask).toHaveBeenCalledTimes(1);
  });
});

describe('describeMediaError', () => {
  it('busy camera', () => {
    expect(describeMediaError({ name: 'NotReadableError' }, 'camera')).toMatchObject({ title: 'Your camera is busy', action: 'retry' });
  });
  it('privacy block', () => {
    expect(describeMediaError({ name: 'NotAllowedError' }, 'mic')).toMatchObject({ title: 'Windows is blocking the microphone', action: 'privacy' });
  });
  it('missing device', () => expect(describeMediaError({ name: 'NotFoundError' }, 'camera').title).toBe('No camera found'));
});
