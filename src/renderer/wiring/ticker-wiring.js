// Connects the Ticker panel and its key (Ctrl+Alt+T at first), which works from any app and during a take.
// The key is only held while there is a message to show.
import { tickerMessages } from '../../shared/settings-ticker.js';
import { mountFixedKey } from '../ui/key-field.js';
import { mountTickerPanel } from '../ui/ticker-panel.js';

export function wireTicker({ state, keys }) {
  mountTickerPanel(state);
  keys.handle('ticker', () => state.update((s) => ({ ...s, ticker: { ...s.ticker, on: !s.ticker.on } })));
  mountFixedKey({ state, keys, action: 'ticker' });
  const follow = ({ ticker }) => keys.setUsable(['ticker'], tickerMessages(ticker.text).length > 0);
  state.subscribe(follow);
  follow(state.get());
}
