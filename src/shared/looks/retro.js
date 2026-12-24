// Retro. Old photos, tapes and TV.
// Each step is [what to do, how much]; see ../colour-ops.js.
import { cast, contrast, fade, gamma, mono, saturation, splitTone } from '../colour-ops.js';

export const RETRO = [
  { id: 'seventies', name: '70s warm', steps: [[saturation, 0.85], [cast, [1.08, 0.98, 0.72]], [contrast, -0.1], [fade, 0.08, 0.05]] },
  { id: 'eighties', name: '80s pop', steps: [[saturation, 1.35], [splitTone, [0.06, -0.02, 0.08], [0.04, -0.02, 0.03]], [contrast, 0.1], [fade, 0.04, 0.02]] },
  { id: 'nineties', name: '90s camcorder', steps: [[saturation, 0.8], [contrast, -0.15], [gamma, 1.1], [splitTone, [-0.01, 0.01, 0.05], [0, 0.03, 0]], [fade, 0.07, 0.07]] },
  { id: 'instant-photo', name: 'Instant photo', steps: [[gamma, 1.15], [contrast, 0.12], [splitTone, [-0.03, 0.05, 0.09], [0.07, 0.04, -0.08]], [saturation, 0.85], [fade, 0.1, 0.03]] },
  { id: 'sepia', name: 'Sepia', steps: [[mono, [0.1, 0.02, -0.1]], [contrast, 0.05], [fade, 0.04, 0.04]] },
  { id: 'worn-tape', name: 'Worn tape', steps: [[saturation, 0.6], [splitTone, [0.05, 0, 0.08], [-0.03, 0.03, 0.04]], [contrast, -0.25], [fade, 0.06, 0.06]] },
];
