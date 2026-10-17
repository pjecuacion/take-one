// The bar under the preview: Record/Stop, timer, 3-2-1 switch, save folder, countdown number.
const $ = (selector) => document.querySelector(selector);

const LABELS = { idle: 'Record', countdown: 'Cancel', recording: 'Stop', saving: 'Saving…' };

export function mountRecordBar({ state, onPress, onChooseFolder }) {
  const button = $('#record-btn');
  const label = button.querySelector('.label');
  const timer = $('#timer');
  const countdown = $('#countdown');
  const toggle = $('#countdown-toggle');
  const folder = $('#folder-label');
  const change = $('#folder-change');

  button.addEventListener('click', () => onPress());
  change.addEventListener('click', () => onChooseFolder());
  toggle.addEventListener('change', () => state.update((s) => ({ ...s, countdown: toggle.checked })));

  const renderSettings = (s) => {
    toggle.checked = s.countdown;
    folder.textContent = s.outputFolder;
    folder.title = s.outputFolder;
  };
  state.subscribe(renderSettings);
  renderSettings(state.get());

  return {
    render(phase) {
      label.textContent = LABELS[phase];
      button.classList.toggle('recording', phase === 'recording');
      button.disabled = phase === 'saving';
      timer.classList.toggle('live', phase === 'recording');
      toggle.disabled = phase !== 'idle';
      change.disabled = phase !== 'idle';
    },
    setElapsed(text) {
      timer.textContent = text;
    },
    showCountdown(n) {
      countdown.hidden = n == null;
      countdown.textContent = n == null ? '' : String(n);
    },
  };
}
