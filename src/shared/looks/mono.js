// Black & white. No colour at all.
// Each step is [what to do, how much]; see ../colour-ops.js.
import { contrast, fade, gamma, mono } from '../colour-ops.js';

export const MONO = [
  { id: 'mono-soft', name: 'Soft black & white', steps: [[mono], [contrast, -0.1], [fade, 0.05, 0.03]] },
  { id: 'mono-film', name: 'Film black & white', steps: [[mono], [contrast, 0.35], [gamma, 0.92]] },
  { id: 'silver', name: 'Silver', steps: [[mono], [gamma, 1.15], [contrast, 0.15]] },
  { id: 'noir', name: 'Noir', steps: [[mono], [gamma, 0.7], [contrast, 0.8]] },
  { id: 'faded-ink', name: 'Faded ink', steps: [[mono, [-0.01, 0, 0.03]], [contrast, 0.1], [fade, 0.14, 0.05]] },
  { id: 'charcoal', name: 'Charcoal', steps: [[mono], [gamma, 0.8], [contrast, -0.1], [fade, 0.05, 0.12]] },
];
