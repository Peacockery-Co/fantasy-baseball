import { TradeError, loadLeague, planTrade, submitTrade } from './espn.js';

const $ = (id) => document.getElementById(id);
const COPY = {
  propose: { title: 'Propose this trade?', go: 'Send to ESPN', done: 'Trade proposed' },
  accept: { title: 'Accept this trade?', go: 'Accept trade', done: 'Trade accepted' },
  decline: { title: 'Decline this trade?', go: 'Decline trade', done: 'Trade declined' },
  cancel: { title: 'Cancel your trade offer?', go: 'Cancel offer', done: 'Offer canceled' },
};
const keepAlive = setInterval(() => chrome.runtime.sendMessage({ type: 'keepAlive' }).catch(() => {}), 20000);
const report = (result) => chrome.runtime.sendMessage({ type: 'result', result }).catch(() => {});

function fill(id, names) {
  $(id).replaceChildren(...names.map((n) => Object.assign(document.createElement('li'), { textContent: n })));
}

function end(title, message, tone) {
  clearInterval(keepAlive);
  $('title').textContent = title;
  $('title').className = tone;
  $('message').textContent = message;
  $('go').hidden = true;
  $('close').textContent = 'Close';
  $('close').disabled = false;
  $('close').focus();
}

async function showError(err) {
  const known = err instanceof TradeError;
  const message = known ? err.message : 'Something went wrong in the extension.';
  await report({ ok: false, code: known ? err.code : 'UNEXPECTED', message });
  $('details').hidden = true;
  end(known && err.code === 'UNKNOWN_RESULT' ? 'Check ESPN' : 'Trade not sent', message, 'bad');
}

$('close').addEventListener('click', () => window.close());

const request = await chrome.runtime.sendMessage({ type: 'getRequest' });
if (!request) {
  end('Nothing to confirm', 'Start again from fbanon.com.', '');
} else {
  const copy = COPY[request.action];
  try {
    const { view } = planTrade(request, await loadLeague(request.leagueId));
    $('title').textContent = copy.title;
    $('message').textContent = `${view.myTeam} and ${view.otherTeams.join(', ')} in ${view.league}`;
    fill('receiving', view.receiving);
    fill('sending', view.sending);
    if (view.comment) { $('comment').textContent = `Message: ${view.comment}`; $('comment').hidden = false; }
    if (view.reviewHours && ['propose', 'accept'].includes(request.action)) {
      $('review').textContent = `Accepted trades have a ${view.reviewHours}-hour review before players move.`;
    }
    $('details').hidden = false;
    $('go').textContent = copy.go;
    $('go').hidden = false;

    $('go').addEventListener('click', async () => {
      $('go').disabled = true;
      $('close').disabled = true;
      $('go').textContent = 'Sending...';
      try {
        // Rosters can change while this window is open, so check again.
        const ctx = await loadLeague(request.leagueId);
        const plan = planTrade(request, ctx);
        if (!(await chrome.runtime.sendMessage({ type: 'submitting' }))) {
          throw new TradeError('TIMED_OUT', 'This request expired. Start again from fbanon.com.');
        }
        const result = await submitTrade(request, ctx, plan.body);
        await report({ ok: true, ...result });
        end(copy.done, 'You can close this window.', 'good');
      } catch (err) {
        await showError(err);
      }
    });
  } catch (err) {
    await showError(err);
  }
}
