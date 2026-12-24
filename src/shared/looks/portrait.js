// Portrait. Made for faces: skin always stays a natural colour.
// Each step is [what to do, how much]; see ../colour-ops.js.
import { contrast, gamma, saturation, tint, warmth } from '../colour-ops.js';

export const PORTRAIT = [
  { id: 'peach', name: 'Peach', steps: [[warmth, 0.7], [tint, 1.7], [gamma, 1.18]] },
  { id: 'honey', name: 'Honey', steps: [[warmth, 0.8], [gamma, 1.04], [saturation, 1.08], [contrast, 0.1]] },
  { id: 'porcelain', name: 'Porcelain', steps: [[gamma, 1.32], [saturation, 0.72], [tint, 0.5]] },
  { id: 'bronze', name: 'Bronze', steps: [[warmth, 0.7], [gamma, 0.88], [contrast, 0.22], [saturation, 1.1]] },
  { id: 'fresh', name: 'Fresh', steps: [[gamma, 1.2], [warmth, -0.55], [saturation, 1.28], [contrast, 0.15]] },
  { id: 'studio', name: 'Studio', steps: [[contrast, 0.55], [saturation, 0.88]] },
];
