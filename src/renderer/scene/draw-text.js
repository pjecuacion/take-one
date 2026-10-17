// Text overlays: measuring (for the selection box) and drawing, with optional bar and outline.
import { roundRectPath } from './draw-shapes.js';

export function fontString(o) {
  return `${o.bold ? 'bold ' : ''}${o.size}px "${o.font}"`;
}

/** Text block size for a given measure function: (text, font) => width in px. */
export function layoutText(o, measure) {
  const font = fontString(o);
  const lines = String(o.text ?? '').split('\n');
  const lineHeight = o.size * 1.2;
  const padding = o.bg ? o.size * 0.3 : 0;
  const widest = Math.max(0, ...lines.map((line) => measure(line, font)));
  return {
    lines,
    lineHeight,
    padding,
    w: Math.max(40, widest + padding * 2),
    h: lines.length * lineHeight + padding * 2,
  };
}

export function canvasMeasure(ctx) {
  return (text, font) => {
    ctx.font = font;
    return ctx.measureText(text).width;
  };
}

export function drawText(ctx, o) {
  const layout = layoutText(o, canvasMeasure(ctx));
  if (o.bg) {
    const base = ctx.globalAlpha;
    ctx.globalAlpha = base * o.bgOpacity;
    ctx.fillStyle = o.bgColor;
    roundRectPath(ctx, o.x, o.y, layout.w, layout.h, o.bgRadius);
    ctx.fill();
    ctx.globalAlpha = base;
  }
  ctx.font = fontString(o);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  layout.lines.forEach((line, i) => {
    const x = o.x + layout.padding;
    const y = o.y + layout.padding + layout.lineHeight * (i + 0.5);
    if (o.outline) {
      ctx.lineWidth = o.size / 12;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(line, x, y);
    }
    ctx.fillStyle = o.color;
    ctx.fillText(line, x, y);
  });
}
