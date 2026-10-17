// Shape overlays: box (square, rounded), circle, triangle, star, arrow and image.

export function roundRectPath(ctx, x, y, w, h, radius = 0) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(radius, w / 2, h / 2)));
}

function paint(ctx, o) {
  if (o.fill) {
    ctx.fillStyle = o.fill;
    ctx.fill();
  }
  if (o.stroke && o.strokeWidth > 0) {
    ctx.lineWidth = o.strokeWidth;
    ctx.strokeStyle = o.stroke;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export function drawBox(ctx, o) {
  roundRectPath(ctx, o.x, o.y, o.w, o.h, o.radius ?? 0);
  paint(ctx, o);
}

export function drawEllipse(ctx, o) {
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
  paint(ctx, o);
}

export function drawTriangle(ctx, o) {
  ctx.beginPath();
  ctx.moveTo(o.x + o.w / 2, o.y);
  ctx.lineTo(o.x + o.w, o.y + o.h);
  ctx.lineTo(o.x, o.y + o.h);
  ctx.closePath();
  paint(ctx, o);
}

/** Corner points of a 5-point star filling the overlay's box. */
export function starPoints(o, points = 5, inner = 0.45) {
  const rx = o.w / 2;
  const ry = o.h / 2;
  return Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : 1;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    return [o.x + rx + Math.cos(a) * rx * r, o.y + ry + Math.sin(a) * ry * r];
  });
}

export function drawStar(ctx, o) {
  ctx.beginPath();
  starPoints(o).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  paint(ctx, o);
}

/** Tip and the two back corners of an arrow head: 4× thickness long, 4× thickness wide. */
export function arrowHead(x1, y1, x2, y2, thickness) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const bx = x2 - ux * thickness * 4;
  const by = y2 - uy * thickness * 4;
  const half = thickness * 2;
  return [[x2, y2], [bx - uy * half, by + ux * half], [bx + uy * half, by - ux * half]];
}

export function drawArrow(ctx, o) {
  const [tip, left, right] = arrowHead(o.x1, o.y1, o.x2, o.y2, o.thickness);
  const baseX = (left[0] + right[0]) / 2;
  const baseY = (left[1] + right[1]) / 2;
  ctx.strokeStyle = o.color;
  ctx.fillStyle = o.color;
  ctx.lineWidth = o.thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(o.x1, o.y1);
  ctx.lineTo(baseX, baseY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(...tip);
  ctx.lineTo(...left);
  ctx.lineTo(...right);
  ctx.closePath();
  ctx.fill();
}

export function drawImage(ctx, o, images) {
  const img = images.get(o.src);
  if (img) ctx.drawImage(img, o.x, o.y, o.w, o.h);
}
