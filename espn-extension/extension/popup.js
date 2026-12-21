import { LEAGUES } from './config.js';
import { TradeError, getStatus } from './espn.js';

const el = document.getElementById('status');
try {
  const { teamName } = await getStatus(LEAGUES[0].leagueId);
  el.textContent = `Connected to ESPN as ${teamName}.`;
  el.className = 'good';
} catch (err) {
  el.textContent = err instanceof TradeError ? err.message : 'Something went wrong.';
  el.className = 'bad';
}
