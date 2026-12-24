// The camera look on the graphics card: soft skin, face light and the colour filter, applied to
// each camera frame before it's drawn. When nothing is on, the frame passes through untouched.
import { lookUniforms } from '../../shared/camera-look-params.js';
import { frameSize } from '../scene/draw-crop.js';
import { createProgram, makeLutTexture, makeTarget, makeTexture } from './gl-utils.js';
import { BLUR, FINAL, VERTEX } from './shaders.js';

function setupGl(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('This PC\'s graphics card can\'t run the camera look (no WebGL2).');
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const blur = createProgram(gl, VERTEX, BLUR);
  const final = createProgram(gl, VERTEX, FINAL);
  for (const p of [blur, final]) {
    const loc = gl.getAttribLocation(p.program, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }
  return { gl, blur, final, source: makeTexture(gl), passA: makeTarget(gl), passB: makeTarget(gl), lut: makeLutTexture(gl) };
}

const WARM_LOOK = { softSkin: 'light', faceLight: 0.2, filter: 'none', filterStrength: 0 }; // uses every part

export function createCameraLookStage({ canvas = document.createElement('canvas') } = {}) {
  let g = null;
  let broken = null;
  let lut = null; // { size, domainMin, domainMax } of the loaded LUT
  try {
    g = setupGl(canvas);
    canvas.addEventListener('webglcontextlost', () => { broken = new Error('The graphics card reset.'); });
  } catch (err) {
    broken = err;
  }

  function draw(program, target, w, h, flip) {
    const { gl } = g;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(program.program);
    gl.uniform1f(program.at('uFlip'), flip ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function bind(unit, target, tex) {
    const { gl } = g;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(target, tex);
  }

  function blurPasses(u, w, h) {
    const { gl, blur, source, passA, passB } = g;
    passA.size(w, h);
    passB.size(w, h);
    const step = u.radius / 6;
    gl.useProgram(blur.program);
    gl.uniform1i(blur.at('uSrc'), 0);
    gl.uniform1f(blur.at('uRange'), u.range);
    bind(0, gl.TEXTURE_2D, source);
    gl.uniform2f(blur.at('uStep'), step / w, 0);
    draw(blur, passA, w, h, false);
    bind(0, gl.TEXTURE_2D, passA.tex);
    gl.uniform2f(blur.at('uStep'), 0, step / h);
    draw(blur, passB, w, h, false);
  }

  function finalPass(u, w, h) {
    const { gl, final, source, passB } = g;
    passB.size(w, h); // sampled even when soft skin is off, so it must have a size
    const f = (name, v) => gl.uniform1f(final.at(name), v);
    const area = (name, e) => gl.uniform4f(final.at(name), e?.x ?? 0, e?.y ?? 0, e?.rx ?? 1, e?.ry ?? 1);
    gl.useProgram(final.program);
    bind(0, gl.TEXTURE_2D, source);
    bind(1, gl.TEXTURE_2D, passB.tex);
    bind(2, gl.TEXTURE_3D, g.lut.tex);
    gl.uniform1i(final.at('uOrig'), 0);
    gl.uniform1i(final.at('uSoft'), 1);
    gl.uniform1i(final.at('uLut'), 2);
    gl.uniform2f(final.at('uSize'), w, h);
    f('uSmooth', u.smooth);
    area('uSkinArea', u.skinArea);
    f('uHasSkinArea', u.skinArea ? 1 : 0);
    f('uLift', u.lift);
    area('uLightArea', u.lightArea);
    f('uLutMix', lut ? u.lutMix : 0);
    f('uLutSize', lut?.size ?? 2);
    gl.uniform3fv(final.at('uLutMin'), lut?.domainMin ?? [0, 0, 0]);
    gl.uniform3fv(final.at('uLutMax'), lut?.domainMax ?? [1, 1, 1]);
    draw(final, null, w, h, true);
  }

  /** The camera frame with the look applied (a canvas), or the frame itself when there's nothing to do. */
  function apply(frame, look, face) {
    if (broken || !frame) return frame;
    const { w, h } = frameSize(frame);
    const u = lookUniforms(look, face, { w, h });
    if (!u.smooth && !u.lift && !(lut && u.lutMix)) return frame;
    try {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const { gl } = g;
      bind(0, gl.TEXTURE_2D, g.source);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);
      if (u.smooth) blurPasses(u, w, h);
      finalPass(u, w, h);
      return canvas;
    } catch (err) {
      broken = err;
      return frame;
    }
  }

  return {
    /** Why the camera look can't run on this PC, or null when it can. */
    problem: () => broken,
    /** A LUT from parseCube / bakeLook, or null for no colour filter. */
    setLut(next) {
      lut = null;
      if (!next || broken) return;
      g.lut.load(next.size, next.data);
      lut = { size: next.size, domainMin: next.domainMin ?? [0, 0, 0], domainMax: next.domainMax ?? [1, 1, 1] };
    },
    apply,
    /** The first frame is slow: do it with one nobody sees. */
    warmUp: (frame) => { apply(frame, WARM_LOOK, null); },
  };
}
