import { ALLOWED_ORIGINS, CONFIRM_TIMEOUT_MS } from './config.js';
import { TradeError, getLeague, getStatus, parseRequest } from './espn.js';

let current = null; // one confirmation at a time

const fail = (err) => ({
  ok: false,
  code: err instanceof TradeError ? err.code : 'UNEXPECTED',
  message: err instanceof TradeError ? err.message : 'Something went wrong in the extension.',
});

function finish(result) {
  if (!current) return;
  const done = current;
  current = null;
  clearTimeout(done.timer);
  done.respond(result);
}

async function openConfirm(request, sender, respond) {
  if (current) {
    if (current.windowId) chrome.windows.update(current.windowId, { focused: true }).catch(() => {});
    respond(fail(new TradeError('BUSY', 'Another trade is waiting for your confirmation.')));
    return;
  }
  const mine = { request, respond, windowId: null, submitting: false, timer: null };
  current = mine;
  mine.timer = setTimeout(() => {
    if (current !== mine || mine.submitting) return;
    finish({ ok: false, code: 'TIMED_OUT', message: 'The confirmation timed out. Nothing was sent.' });
    if (mine.windowId) chrome.windows.remove(mine.windowId).catch(() => {});
  }, CONFIRM_TIMEOUT_MS);
  try {
    const win = await chrome.windows.create({
      url: 'confirm.html', type: 'popup', width: 440, height: 600, focused: true,
      incognito: Boolean(sender.tab?.incognito),
    });
    mine.windowId = win.id;
  } catch (err) {
    if (current === mine) finish(fail(err));
  }
}

// Messages from fbanon.com.
chrome.runtime.onMessageExternal.addListener((msg, sender, respond) => {
  if (!ALLOWED_ORIGINS.includes(sender.origin) || sender.frameId !== 0) {
    respond(fail(new TradeError('NOT_ALLOWED', "This site can't use the extension.")));
    return false;
  }
  if (msg?.type === 'ping') {
    respond({ ok: true, version: chrome.runtime.getManifest().version });
    return false;
  }
  if (msg?.type === 'status') {
    getStatus(msg.leagueId).then((s) => respond({ ok: true, ...s }), (err) => respond(fail(err)));
    return true;
  }
  if (msg?.type === 'league') {
    getLeague(msg.leagueId).then((l) => respond({ ok: true, ...l }), (err) => respond(fail(err)));
    return true;
  }
  if (msg?.type === 'trade') {
    try {
      openConfirm(parseRequest(msg.trade), sender, respond);
      return true;
    } catch (err) {
      respond(fail(err));
      return false;
    }
  }
  respond(fail(new TradeError('BAD_REQUEST', 'Unknown message.')));
  return false;
});

// Messages from our own confirm window.
chrome.runtime.onMessage.addListener((msg, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  if (msg.type === 'getRequest') respond(current ? current.request : null);
  if (msg.type === 'submitting') { if (current) current.submitting = true; respond(Boolean(current)); }
  if (msg.type === 'result') { finish(msg.result); respond(true); }
  if (msg.type === 'keepAlive') respond(true); // keeps this worker running while the window is open
});

chrome.windows.onRemoved.addListener((id) => {
  if (current?.windowId !== id) return;
  finish(current.submitting
    ? { ok: false, code: 'UNKNOWN_RESULT', message: 'The window closed while sending. Check Pending Moves on ESPN.' }
    : { ok: false, code: 'USER_CANCELED', message: 'Nothing was sent.' });
});
