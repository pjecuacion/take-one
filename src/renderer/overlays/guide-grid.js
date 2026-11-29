// The 3×3 grid on the see-through layer above the preview (R53). It helps you line up the
// picture and never reaches the recording.

const LINE = 'rgba(255, 255, 255, 0.6)';
const EDGE = 'rgba(0, 0, 0, 0.35)'; // a faint dark edge, so the line shows on light pictures too

/** The four lines for a w × h layer, at thirds: two up-and-down, then two across. */
export function thirdsLines(w, h) {
  const at = (size, i) => Math.round((size * i) / 3);
  return [
    ...[1, 2].map((i) => ({ x1: at(w, i), y1: 0, x2: at(w, i), y2: h })),
    ...[1, 2].map((i) => ({ x1: 0, y1: at(h, i), x2: w, y2: at(h, i) })),
  ];
}

function strokeLines(ctx, lines, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const l of lines) {
    ctx.moveTo(l.x1, l.y1);
    ctx.lineTo(l.x2, l.y2);
  }
  ctx.stroke();
}

/** dpr: the screen's pixel ratio, so the line looks equally thin on every screen. */
export function drawGrid(ctx, w, h, dpr = 1) {
  const lines = thirdsLines(w, h);
  ctx.save();
  strokeLines(ctx, lines, EDGE, 3 * dpr);
  strokeLines(ctx, lines, LINE, dpr);
  ctx.restore();
}
