// Film. The feel of film stock: soft blacks, gentle highlights.
// Each step is [what to do, how much]; see ../colour-ops.js.
import { contrast, fade, gamma, saturation, splitTone, warmth } from '../colour-ops.js';

export const FILM = [
  { id: 'soft-film', name: 'Soft film', steps: [[contrast, -0.22], [saturation, 0.8], [fade, 0.05, 0.03], [warmth, 0.1]] },
  { id: 'warm-film', name: 'Warm film', steps: [[warmth, 1], [saturation, 0.92], [contrast, 0.08], [splitTone, [-0.01, 0.01, -0.01], [0.04, 0.015, -0.04]], [fade, 0.05, 0.03]] },
  { id: 'sunny-print', name: 'Sunny print', steps: [[warmth, 0.5], [gamma, 1.1], [contrast, 0.15], [saturation, 1.12], [splitTone, [0, 0.02, 0.01], [0.03, 0.02, -0.03]]] },
  { id: 'cool-print', name: 'Cool print', steps: [[warmth, -0.35], [splitTone, [-0.02, 0.03, 0.04], [0, 0.01, 0]], [saturation, 0.95], [contrast, 0.15], [fade, 0.03, 0.02]] },
  { id: 'faded-negative', name: 'Faded negative', steps: [[contrast, -0.18], [splitTone, [-0.04, 0.05, 0.04], [0.05, 0.02, -0.06]], [saturation, 0.7], [fade, 0.12, 0.05]] },
  { id: 'slide-film', name: 'Slide film', steps: [[saturation, 1.18], [gamma, 0.92], [contrast, 0.65]] },
  { id: 'old-cinema', name: 'Old cinema', steps: [[saturation, 0.5], [splitTone, [0.02, 0.01, -0.02], [0.04, 0.03, -0.05]], [contrast, 0.3], [fade, 0.03, 0.05]] },
  { id: 'expired-film', name: 'Expired film', steps: [[splitTone, [0.06, -0.02, 0.07], [0.02, 0.04, -0.06]], [contrast, -0.15], [saturation, 0.85], [fade, 0.05, 0.03]] },
  { id: 'soft-matte', name: 'Soft matte', steps: [[gamma, 0.94], [saturation, 0.8], [fade, 0.16]] },
  { id: 'rich-matte', name: 'Rich matte', steps: [[contrast, 0.6], [saturation, 1.1], [warmth, 0.4], [fade, 0.13, 0.03]] },
];
