// Night & city. Lamps, screens and dark streets. Some colour your skin on purpose.
// Each step is [what to do, how much]; see ../colour-ops.js.
import { cast, contrast, fade, gamma, saturation, splitTone } from '../colour-ops.js';

export const NIGHT = [
  { id: 'street-lamp', name: 'Street lamp', steps: [[saturation, 0.8], [cast, [1.12, 0.9, 0.55]], [gamma, 0.85], [contrast, 0.3]] },
  { id: 'city-blue', name: 'City blue', steps: [[splitTone, [-0.06, 0, 0.12], [0.03, 0.02, 0]], [gamma, 0.92], [contrast, 0.3]] },
  { id: 'purple-haze', name: 'Purple haze', steps: [[splitTone, [0.05, -0.05, 0.1], [0.03, -0.02, 0.07]], [contrast, -0.05], [saturation, 0.9], [fade, 0.05, 0.02]] },
  { id: 'cyber', name: 'Cyber', steps: [[splitTone, [-0.1, 0.05, 0.12], [0.12, -0.04, 0.08]], [saturation, 1.3], [contrast, 0.35]] },
  { id: 'late-train', name: 'Late train', steps: [[splitTone, [-0.04, 0.04, 0.02], [0, 0.03, -0.02]], [saturation, 0.6], [gamma, 0.88], [contrast, 0.25]] },
  { id: 'red-room', name: 'Red room', steps: [[saturation, 0.4], [cast, [1.15, 0.55, 0.5]], [contrast, 0.35]] },
];
