// At startup: offer to recover takes left in .unfinished (for example after a crash).
import { showMessage } from '../ui/messages.js';
import { showSaved, showSaveFailed } from './take-messages.js';

const api = () => window.takeOne.recording;

async function recoverAll(raws, voice) {
  for (const raw of raws) {
    try {
      const result = await api().recover(raw, voice);
      if (result.ok) showSaved(result.file, 'Recovered your unfinished recording', result.voiceCleanUp);
      else showSaveFailed(result);
    } catch (err) {
      showSaveFailed({ reason: err.message, rawPath: raw }); // keep going with the others
    }
  }
}

async function setAsideAll(raws) {
  for (const raw of raws) await api().setAside(raw).catch(() => {});
  showMessage({
    title: 'Set aside',
    detail: 'Moved to the .unfinished\\set-aside folder in your save folder. Nothing was deleted.',
    tone: 'info',
    timeoutMs: 8_000,
    key: 'recover',
  });
}

/** voice: the clean-up for recovered takes ('loudness' or 'off'). */
export async function offerRecovery(folder, voice = 'off') {
  const raws = await api().listUnfinished(folder).catch(() => []);
  if (!raws.length) return;
  const many = raws.length > 1;
  showMessage({
    title: many ? `We found ${raws.length} unfinished recordings` : 'We found an unfinished recording',
    detail: 'The app closed in the middle of a take. Recover it now?',
    tone: 'warn',
    key: 'recover',
    actions: [
      { label: many ? 'Recover all' : 'Recover', onClick: () => recoverAll(raws, voice) },
      { label: 'Not now' },
      { label: 'Set aside', onClick: () => setAsideAll(raws) },
    ],
  });
}
