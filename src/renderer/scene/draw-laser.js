// The animated "laser" frame gamers put around their webcam: a glowing neon border.
// Styles: rainbow (RGB colours flowing round), neon (one colour, gently pulsing),
// sweep (one colour with two bright streaks running round the edge).
import { roundRectPath } from './draw-shapes.js';
import { pixelScale } from './pixel-scale.js';

const TAU = Math.PI * 2;
const SECONDS_PER_LAP = 4;
const GLOW_PASSES = [[5, 0.1], [3, 0.18], [1.8, 0.35]]; // [width ×, alpha] under the bright line

/** 0…1: how far round the frame the animation is at this time (speed 1 = one lap per 4 s). */
export function laserPhase(timeMs, speed = 1) {
  const laps = (timeMs / 1000 / SECONDS_PER_LAP) * speed;
  return ((laps % 1) + 1) % 1;
}

function rainbow(ctx, o, phase) {
  const g = ctx.createConicGradient(phase * TAU, o.x + o.w / 2, o.y + o.h / 2);
  for (let i = 0; i <= 6; i += 1) g.addColorStop(i / 6, `hsl(${i * 60}, 100%, 60%)`);
  return g;
}

function strokeGlow(ctx, o, colour, strength) {
  const base = ctx.globalAlpha;
  ctx.strokeStyle = colour;
  for (const [width, alpha] of GLOW_PASSES) {
    ctx.globalAlpha = base * Math.min(1, alpha * strength);
    ctx.lineWidth = o.thickness * width;
    ctx.stroke();
  }
  ctx.globalAlpha = base;
  ctx.lineWidth = o.thickness;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)'; // white-hot core
  ctx.lineWidth = Math.max(1, o.thickness * 0.3);
  ctx.stroke();
}

/** Rectangle (rounded) or circle/ellipse outline. */
export function laserPath(ctx, o) {
  if (o.shape === 'circle') {
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
  } else {
    roundRectPath(ctx, o.x, o.y, o.w, o.h, o.radius);
  }
}

/** Length of the outline, so the sweep streaks have a steady size (ellipse: Ramanujan's formula). */
export function laserPerimeter(o) {
  if (o.shape !== 'circle') return 2 * (o.w + o.h);
  const a = o.w / 2;
  const b = o.h / 2;
  return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
}

function strokeSweep(ctx, o, phase) {
  const perimeter = laserPerimeter(o);
  const streak = perimeter * 0.08;
  const base = ctx.globalAlpha;
  ctx.setLineDash([streak, perimeter / 2 - streak]);
  ctx.lineDashOffset = -phase * perimeter;
  ctx.lineCap = 'round';
  // coloured glow around the streak, then a thin white-hot core
  ctx.strokeStyle = o.color;
  ctx.shadowColor = o.color;
  ctx.shadowBlur = o.thickness * 4 * pixelScale(ctx); // shadows are always in real pixels
  ctx.globalAlpha = base * 0.9;
  ctx.lineWidth = o.thickness * 2.2;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = base;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, o.thickness * 0.7);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineCap = 'butt';
}

export function drawLaser(ctx, o, timeMs) {
  const phase = laserPhase(timeMs, o.speed);
  const colour = o.style === 'rainbow' ? rainbow(ctx, o, phase) : o.color;
  const pulse = o.style === 'neon' ? 0.7 + 0.3 * Math.sin(phase * TAU * 2) : 1;
  ctx.lineJoin = 'round';
  laserPath(ctx, o);
  strokeGlow(ctx, o, colour, o.glow * pulse);
  if (o.style === 'sweep') strokeSweep(ctx, o, phase);
}
