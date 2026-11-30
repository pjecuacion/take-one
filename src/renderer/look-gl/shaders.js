// The camera look shaders. Textures hold the camera picture with row 0 at the top; positions in
// uniforms are camera pixels (y down), the same space the face finder reports in.

/** A triangle that covers the whole target. uFlip = 1 for the visible canvas (GL draws bottom-up). */
export const VERTEX = `#version 300 es
in vec2 aPos;
uniform float uFlip;
out vec2 vUv;
void main() {
  vUv = (aPos + 1.0) * 0.5;
  if (uFlip > 0.5) vUv.y = 1.0 - vUv.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

/**
 * One direction of an edge-keeping blur: neighbours count less the more their colour differs
 * from this pixel, so edges (eyes, lips, hair, the outline of your face) stay sharp.
 */
export const BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform vec2 uStep;
uniform float uRange;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec3 c = texture(uSrc, vUv).rgb;
  vec3 sum = c;
  float total = 1.0;
  float k = 1.0 / (2.0 * uRange * uRange);
  for (int i = 1; i <= 6; i++) {
    float fi = float(i);
    float near = exp(-fi * fi / 18.0);
    for (int s = -1; s <= 1; s += 2) {
      vec3 n = texture(uSrc, vUv + uStep * fi * float(s)).rgb;
      vec3 d = n - c;
      float w = near * exp(-dot(d, d) * k);
      sum += n * w;
      total += w;
    }
  }
  outColor = vec4(sum / total, 1.0);
}`;

/** Soft skin (skin colours near the face), face light, then the colour filter. */
export const FINAL = `#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler2D uOrig;
uniform sampler2D uSoft;
uniform sampler3D uLut;
uniform vec2 uSize;
uniform float uSmooth;
uniform vec4 uSkinArea;
uniform float uHasSkinArea;
uniform float uLift;
uniform vec4 uLightArea;
uniform float uLutMix;
uniform float uLutSize;
uniform vec3 uLutMin;
uniform vec3 uLutMax;
in vec2 vUv;
out vec4 outColor;

// Skin colours in YCbCr (Cb about 77-127, Cr about 133-173 of 255), with soft edges.
float skinTone(vec3 c) {
  float y = dot(c, vec3(0.299, 0.587, 0.114));
  float cb = 0.5 + dot(c, vec3(-0.168736, -0.331264, 0.5));
  float cr = 0.5 + dot(c, vec3(0.5, -0.418688, -0.081312));
  float a = smoothstep(0.26, 0.31, cb) * (1.0 - smoothstep(0.50, 0.55, cb));
  float b = smoothstep(0.50, 0.54, cr) * (1.0 - smoothstep(0.68, 0.73, cr));
  return a * b * smoothstep(0.06, 0.18, y);
}

// 1 in the middle of the ellipse, fading to 0 at its edge.
float inside(vec2 p, vec4 e) {
  return 1.0 - smoothstep(0.55, 1.0, length((p - e.xy) / e.zw));
}

void main() {
  vec2 px = vUv * uSize;
  vec3 c = texture(uOrig, vUv).rgb;
  if (uSmooth > 0.0) {
    float area = uHasSkinArea > 0.5 ? inside(px, uSkinArea) : 1.0;
    c = mix(c, texture(uSoft, vUv).rgb, skinTone(c) * area * uSmooth);
  }
  if (uLift > 0.0) {
    vec3 lifted = 1.0 - (1.0 - c) * (1.0 - uLift);
    c = mix(c, lifted, inside(px, uLightArea));
  }
  if (uLutMix > 0.0) {
    vec3 t = clamp((c - uLutMin) / (uLutMax - uLutMin), 0.0, 1.0);
    vec3 graded = texture(uLut, (t * (uLutSize - 1.0) + 0.5) / uLutSize).rgb;
    c = mix(c, clamp(graded, 0.0, 1.0), uLutMix);
  }
  outColor = vec4(c, 1.0);
}`;
