// Which AI voice model "Pro mic (AI)" uses (R67, R72): Sidon, or the stand-in in tests so they
// run on any machine without the model or the internet (TAKEONE_FAKE_ENHANCER=1).
import { isTestMode } from '../paths.js';
import { createFakeEnhancer } from './fake-enhancer.js';
import { createSidonEnhancer } from './sidon-enhancer.js';

export function createEnhancer(app) {
  if (isTestMode() && process.env.TAKEONE_FAKE_ENHANCER === '1') return createFakeEnhancer();
  return createSidonEnhancer({ userData: app.getPath('userData') });
}
