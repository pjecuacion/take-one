// The record button's states: idle → countdown → recording → saving → idle.
// A pure reducer: it returns the next state and the one side effect to run.

export const initialRecordState = { phase: 'idle', error: null };

const stay = (state) => ({ state, effect: null });
const go = (phase, effect, error = null) => ({ state: { phase, error }, effect });

export function recordReducer(state, event) {
  const { type } = event;
  switch (state.phase) {
    case 'idle':
      if (type === 'press') return event.countdownOn ? go('countdown', 'start-countdown') : go('recording', 'start-recording');
      return stay(state);
    case 'countdown':
      if (type === 'press' || type === 'cancel') return go('idle', 'cancel-countdown');
      if (type === 'countdown-done') return go('recording', 'start-recording');
      if (type === 'failed') return go('idle', 'cancel-countdown', event.message);
      return stay(state);
    case 'recording':
      if (type === 'press') return go('saving', 'stop-recording');
      if (type === 'failed') return go('saving', 'stop-recording', event.message);
      if (type === 'start-failed') return go('idle', null, event.message);
      return stay(state); // Esc never stops a take
    case 'saving':
      if (type === 'saved') return go('idle', null, state.error);
      if (type === 'save-failed' || type === 'start-failed') return go('idle', null, event.message);
      return stay(state); // presses while saving are ignored
    default:
      return stay(state);
  }
}

export function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
