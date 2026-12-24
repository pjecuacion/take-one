// Nature & travel. Places and seasons.
// Each step is [what to do, how much]; see ../colour-ops.js.
import { band, contrast, gamma, saturation, splitTone, warmth } from '../colour-ops.js';

export const NATURE = [
  { id: 'forest', name: 'Forest', steps: [[band, { hue: 110, width: 70, turn: 12, sat: 1.25, light: 0.9 }], [splitTone, [-0.02, 0.04, -0.01], [0.01, 0.02, -0.03]], [contrast, 0.2], [saturation, 0.92]] },
  { id: 'ocean', name: 'Ocean', steps: [[band, { hue: 210, width: 70, turn: -15, sat: 1.3 }], [splitTone, [-0.05, 0.03, 0.06], [-0.01, 0.02, 0.02]], [gamma, 1.05], [contrast, 0.15]] },
  { id: 'autumn', name: 'Autumn', steps: [[band, { hue: 100, width: 80, turn: -55, sat: 1.1 }], [warmth, 0.6], [saturation, 1.05], [contrast, 0.15]] },
  { id: 'snow', name: 'Snow', steps: [[warmth, -1.1], [gamma, 1.3], [saturation, 0.6], [contrast, 0.1]] },
  { id: 'sunset', name: 'Sunset', steps: [[splitTone, [0.05, -0.03, 0.08], [0.1, 0, -0.08]], [saturation, 1.15], [contrast, 0.1]] },
  { id: 'tropical', name: 'Tropical', steps: [[band, { hue: 200, width: 70, turn: -15, sat: 1.4 }], [saturation, 1.3], [gamma, 1.1], [warmth, 0.3]] },
];
