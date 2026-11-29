// Draws the 3×3 grid, the selection box, its handles and broken-image placeholders on the
// see-through layer above the preview. Nothing here ever reaches the recording.
import { bounds, handlesFor } from './geometry.js';
import { drawGrid } from './guide-grid.js';

const SELECT = '#38bdf8';
const HANDLE_PX = 10;

export function createSelectionLayer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit(out) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { k: w / out.w, dpr };
  }

  function dashedRect(b, k, dpr, colour) {
    ctx.setLineDash([6 * dpr, 4 * dpr]);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5 * dpr;
    ctx.strokeRect(b.x * k, b.y * k, b.w * k, b.h * k);
    ctx.setLineDash([]);
  }

  function drawSelection(o, k, dpr) {
    if (o.type === 'arrow') {
      ctx.strokeStyle = SELECT;
      ctx.lineWidth = 1.5 * dpr;
      ctx.setLineDash([6 * dpr, 4 * dpr]);
      ctx.beginPath();
      ctx.moveTo(o.x1 * k, o.y1 * k);
      ctx.lineTo(o.x2 * k, o.y2 * k);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      dashedRect(bounds(o), k, dpr, SELECT);
    }
    const size = HANDLE_PX * dpr;
    for (const h of handlesFor(o)) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = SELECT;
      ctx.lineWidth = 2 * dpr;
      ctx.fillRect(h.x * k - size / 2, h.y * k - size / 2, size, size);
      ctx.strokeRect(h.x * k - size / 2, h.y * k - size / 2, size, size);
    }
  }

  function drawMissing(o, k, dpr) {
    dashedRect(o, k, dpr, '#f59e0b');
    ctx.fillStyle = '#f59e0b';
    ctx.font = `${12 * dpr}px "Segoe UI"`;
    ctx.fillText('Image missing', o.x * k + 6 * dpr, o.y * k + 16 * dpr);
  }

  return {
    /** scene: { out, overlays }, selected: overlay or null, isBroken: (src) => boolean, grid: boolean */
    render({ scene, selected, isBroken, grid = false }) {
      const { k, dpr } = fit(scene.out);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (grid) drawGrid(ctx, canvas.width, canvas.height, dpr); // under the selection box
      for (const o of scene.overlays) {
        if (o.type === 'image' && o.visible && isBroken(o.src)) drawMissing(o, k, dpr);
      }
      if (selected) drawSelection(selected, k, dpr);
    },
  };
}
