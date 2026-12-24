// Cinematic. Looks from films: strong moods, coloured shadows, deep contrast.
// Each step is [what to do, how much]; see ../colour-ops.js.
import { band, cast, contrast, fade, gamma, saturation, splitTone, tint, warmth } from '../colour-ops.js';

export const CINEMA = [
  { id: 'teal-orange', name: 'Teal & orange', steps: [[splitTone, [-0.05, 0.02, 0.06], [0.05, 0.01, -0.05]], [contrast, 0.2], [saturation, 1.05]] },
  { id: 'pastel', name: 'Pastel', steps: [[contrast, -0.35], [fade, 0.08, 0.02], [saturation, 0.75], [tint, 0.4], [gamma, 1.05]] },
  { id: 'cosy', name: 'Cosy', steps: [[warmth, 0.45], [contrast, -0.1], [saturation, 0.95], [gamma, 1.03]] },
  { id: 'gritty', name: 'Gritty', steps: [[saturation, 0.55], [contrast, 0.45], [warmth, -0.15], [tint, -0.4]] },
  { id: 'blockbuster', name: 'Blockbuster', steps: [[band, { hue: 210, width: 70, turn: -20, sat: 1.15 }], [splitTone, [-0.07, 0.01, 0.08], [0.07, 0.02, -0.07]], [contrast, 0.4], [saturation, 1.12]] },
  { id: 'golden-hour', name: 'Golden hour', steps: [[warmth, 1.3], [splitTone, [0.02, 0, -0.02], [0.06, 0.03, -0.06]], [gamma, 1.06], [saturation, 1.1]] },
  { id: 'desert-heat', name: 'Desert heat', steps: [[cast, [1.08, 1, 0.8]], [contrast, 0.25], [saturation, 0.85], [splitTone, [0.03, 0.01, -0.04], [0.03, 0.02, -0.05]]] },
  { id: 'cold-thriller', name: 'Cold thriller', steps: [[warmth, -1.1], [saturation, 0.6], [gamma, 0.9], [contrast, 0.35], [splitTone, [-0.03, 0, 0.04], [0, 0, 0]]] },
  { id: 'neon-night', name: 'Neon night', steps: [[splitTone, [0.05, -0.05, 0.12], [0.05, -0.03, 0.06]], [saturation, 1.4], [gamma, 0.9], [contrast, 0.35]] },
  { id: 'moonlight', name: 'Moonlight', steps: [[saturation, 0.45], [cast, [0.78, 0.92, 1.12]], [gamma, 0.82], [contrast, 0.15]] },
  { id: 'sickly-green', name: 'Sickly green', steps: [[splitTone, [-0.03, 0.04, -0.02], [-0.02, 0.04, -0.05]], [saturation, 0.85], [contrast, 0.2]] },
  { id: 'bleached', name: 'Bleached', steps: [[saturation, 0.35], [gamma, 1.1], [contrast, 0.75]] },
  { id: 'dusty-western', name: 'Dusty western', steps: [[saturation, 0.65], [warmth, 0.8], [splitTone, [0.04, 0.02, -0.02], [0.04, 0.02, -0.06]], [contrast, 0.1], [fade, 0.07, 0.04]] },
  { id: 'deep-space', name: 'Deep space', steps: [[saturation, 0.75], [splitTone, [-0.04, -0.01, 0.09], [-0.01, 0, 0.03]], [gamma, 0.85], [contrast, 0.5]] },
  { id: 'rose-drama', name: 'Rose drama', steps: [[splitTone, [0.05, -0.03, 0.03], [0.04, -0.02, 0.01]], [contrast, 0.25], [saturation, 0.95]] },
  { id: 'deep-shadows', name: 'Deep shadows', steps: [[gamma, 0.72], [contrast, 0.5], [saturation, 0.85]] },
];
