// Everyday. Small, safe changes.
// Each step is [what to do, how much]; see ../colour-ops.js.
import { contrast, fade, gamma, saturation, splitTone, warmth } from '../colour-ops.js';

export const EVERYDAY = [
  { id: 'muted', name: 'Muted', steps: [[saturation, 0.6], [contrast, -0.08], [fade, 0.04, 0.02], [warmth, 0.05]] },
  { id: 'clear', name: 'Clear', steps: [[gamma, 1.12], [contrast, 0.1], [saturation, 1.06], [warmth, -0.06]] },
  { id: 'vivid', name: 'Vivid', steps: [[saturation, 1.22], [contrast, 0.3], [warmth, -0.08]] },
  { id: 'cool', name: 'Cool', steps: [[warmth, -0.6], [contrast, 0.15], [saturation, 0.9], [splitTone, [-0.02, 0, 0.03], [0, 0, 0]]] },
  { id: 'natural', name: 'Natural', steps: [[saturation, 1.05], [contrast, 0.08]] },
  { id: 'glow', name: 'Glow', steps: [[gamma, 1.08], [contrast, -0.05], [warmth, 0.15], [saturation, 1.1], [fade, 0.03]] },
];
