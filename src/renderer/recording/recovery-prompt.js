// At startup: offer to recover takes left in .unfinished (for example after a crash).
import { showMessage } from '../ui/messages.js';
import { showSaved, showSaveFailed } from './take-messages.js';

async function recoverAll(raws) {
  for (const raw of raws) {
    const result = await window.takeOne.recording.recover(raw);
    if (result.ok) showSaved(result.file, 'Recovered your unfinished recording');
    else showSaveFailed(result);
  }
}

export async function offerRecovery(folder) {
  const raws = await window.takeOne.recording.listUnfinished(folder).catch(() => []);
  if (!raws.length) return;
  const many = raws.length > 1;
  showMessage({
    title: many ? `We found ${raws.length} unfinished recordings` : 'We found an unfinished recording',
    detail: 'The app closed in the middle of a take. Recover it now?',
    tone: 'warn',
    key: 'recover',
    actions: [
      { label: many ? 'Recover all' : 'Recover', onClick: () => recoverAll(raws) },
      { label: 'Not now' },
    ],
  });
}
