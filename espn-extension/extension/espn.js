import { LEAGUES } from './config.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLATFORM_VERSION = '39d8c12d1154b14e46ace36ecf2ecb81603e7f7b'; // ESPN web build ID, from the captured requests

export class TradeError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const isId = (n) => Number.isInteger(n) && n !== 0;
const sameSwid = (a, b) => String(a).toUpperCase() === String(b).toUpperCase();

function findLeague(leagueId) {
  const league = LEAGUES.find((l) => l.leagueId === leagueId);
  if (!league) throw new TradeError('LEAGUE_NOT_ALLOWED', "This league isn't enabled in the extension.");
  return league;
}

const pathFor = (l) => `apis/v3/games/${l.game}/seasons/${l.season}/segments/0/leagues/${l.leagueId}`;

// Checks everything the website sends and keeps only known fields.
export function parseRequest(raw) {
  const bad = (msg) => { throw new TradeError('BAD_REQUEST', msg); };
  if (!raw || typeof raw !== 'object') bad('Missing request.');
  const { action, leagueId } = raw;
  if (!findLeague(leagueId).trading) throw new TradeError('TRADING_OFF', "Trading isn't turned on for this league yet.");
  if (action === 'propose') {
    const { withTeamId, send, receive, comment = '', expiresInDays = 2 } = raw;
    const list = (v) => Array.isArray(v) && v.length > 0 && v.length <= 15 && v.every(isId) && new Set(v).size === v.length;
    if (!isId(withTeamId)) bad('withTeamId must be a team ID.');
    if (!list(send) || !list(receive)) bad('send and receive must each list at least one player ID.');
    if (typeof comment !== 'string' || comment.length > 500) bad('comment must be 500 characters or fewer.');
    if (!Number.isInteger(expiresInDays) || expiresInDays < 1 || expiresInDays > 7) bad('expiresInDays must be 1 to 7.');
    return { action, leagueId, withTeamId, send: [...send], receive: [...receive], comment, expiresInDays };
  }
  if (['accept', 'decline', 'cancel'].includes(action)) {
    if (!UUID.test(raw.tradeId)) bad('tradeId is missing or invalid.');
    return { action, leagueId, tradeId: raw.tradeId };
  }
  return bad('Unknown action.');
}

// The SWID identifies the member. It is only ever sent to ESPN.
// espn_s2 is never read; the browser attaches it.
async function getSwid() {
  const cookie = await chrome.cookies.get({ url: 'https://fantasy.espn.com/', name: 'SWID' });
  if (!cookie) throw new TradeError('ESPN_LOGGED_OUT', 'Log in to ESPN in this browser, then try again.');
  return decodeURIComponent(cookie.value);
}

export async function loadLeague(leagueId) {
  const config = findLeague(leagueId);
  const swid = await getSwid();
  const url = `https://lm-api-reads.fantasy.espn.com/${pathFor(config)}?view=mTeam&view=mRoster&view=mPendingTransactions&view=mSettings`;
  let res;
  try {
    res = await fetch(url, { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } });
  } catch {
    throw new TradeError('NETWORK', "Couldn't reach ESPN. Check your connection.");
  }
  if (res.status === 401 || res.status === 403) {
    throw new TradeError('ESPN_LOGGED_OUT', "ESPN didn't accept your login for this league. Log in again, then retry.");
  }
  if (!res.ok) throw new TradeError('ESPN_READ_FAILED', `ESPN returned an error (${res.status}).`);
  const data = await res.json();
  const myTeam = data.teams.find((t) => (t.owners || []).some((o) => sameSwid(o, swid)));
  if (!myTeam) throw new TradeError('NOT_A_MEMBER', "The ESPN account logged in here doesn't own a team in this league.");
  return { config, swid, data, myTeam };
}

function describe(ctx, items) {
  const info = (id) => {
    for (const team of ctx.data.teams) {
      const entry = (team.roster?.entries || []).find((e) => e.playerId === id);
      if (entry) return { id, name: entry.playerPoolEntry?.player?.fullName || `Player ${id}`, teamId: team.id };
    }
    return { id, name: `Player ${id}`, teamId: null };
  };
  const moves = items.map((i) => ({ ...info(i.playerId), from: i.fromTeamId, to: i.toTeamId }));
  if (moves.some((m) => m.teamId !== m.from)) {
    throw new TradeError('ROSTER_CHANGED', 'A player in this trade is no longer on the expected team. Refresh and try again.');
  }
  return moves;
}

// Turns a request into the exact ESPN body plus what to show on the confirm screen.
export function planTrade(req, ctx) {
  const me = ctx.myTeam.id;
  const base = {
    isLeagueManager: false,
    teamId: me,
    memberId: ctx.swid,
    scoringPeriodId: ctx.data.scoringPeriodId,
  };
  let body;
  let moves;
  if (req.action === 'propose') {
    if (req.withTeamId === me) throw new TradeError('BAD_REQUEST', "You can't trade with your own team.");
    const items = [
      ...req.receive.map((playerId) => ({ playerId, type: 'TRADE', fromTeamId: req.withTeamId, toTeamId: me })),
      ...req.send.map((playerId) => ({ playerId, type: 'TRADE', fromTeamId: me, toTeamId: req.withTeamId })),
    ];
    moves = describe(ctx, items);
    body = {
      ...base,
      type: 'TRADE_PROPOSAL',
      executionType: 'EXECUTE',
      items,
      expirationDate: new Date(Date.now() + req.expiresInDays * 86400000).toISOString(),
      comment: req.comment,
    };
  } else {
    const trade = (ctx.data.pendingTransactions || []).find((t) => t.id === req.tradeId);
    if (!trade) throw new TradeError('TRADE_NOT_FOUND', 'This trade is no longer pending on ESPN.');
    const items = (trade.items || []).filter((i) => i.type === 'TRADE');
    if (!items.some((i) => i.fromTeamId === me || i.toTeamId === me)) {
      throw new TradeError('NOT_YOUR_TRADE', "Your team isn't part of this trade.");
    }
    const proposedByMe = trade.teamId === me;
    if (req.action === 'cancel' && !proposedByMe) throw new TradeError('NOT_YOUR_TRADE', 'Only the team that proposed this trade can cancel it.');
    if (req.action !== 'cancel' && proposedByMe) throw new TradeError('NOT_YOUR_TRADE', 'The other team has to respond to this trade.');
    if (trade.type !== 'TRADE_PROPOSAL') throw new TradeError('ALREADY_ACCEPTED', 'This trade was already accepted and is waiting for ESPN to process it.');
    moves = describe(ctx, items);
    body = { ...base, relatedTransactionId: req.tradeId };
    if (req.action === 'cancel') Object.assign(body, { type: 'TRADE_PROPOSAL', executionType: 'CANCEL' });
    if (req.action === 'accept') Object.assign(body, { type: 'TRADE_ACCEPT', executionType: 'EXECUTE' });
    if (req.action === 'decline') Object.assign(body, { type: 'TRADE_DECLINE', executionType: 'EXECUTE', comment: '' });
  }
  const others = [...new Set(moves.flatMap((m) => [m.from, m.to]))].filter((id) => id !== me);
  return {
    body,
    view: {
      action: req.action,
      league: ctx.data.settings?.name || 'ESPN league',
      myTeam: ctx.myTeam.name,
      otherTeams: others.map((id) => ctx.data.teams.find((t) => t.id === id)?.name || `Team ${id}`),
      receiving: moves.filter((m) => m.to === me).map((m) => m.name),
      sending: moves.filter((m) => m.from === me).map((m) => m.name),
      comment: req.comment || '',
      reviewHours: ctx.data.settings?.tradeSettings?.revisionHours ?? null,
    },
  };
}

export async function submitTrade(req, ctx, body) {
  const url = `https://lm-api-writes.fantasy.espn.com/${pathFor(ctx.config)}/transactions/?platformVersion=${PLATFORM_VERSION}`;
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'x-fantasy-platform': 'espn-fantasy-web',
        'x-fantasy-source': 'kona',
      },
      body: JSON.stringify(body),
    });
  } catch {
    // The request may have arrived, so never suggest a blind retry.
    throw new TradeError('UNKNOWN_RESULT', 'The connection dropped. Check Pending Moves on ESPN before trying again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const reason = data?.details?.[0]?.message || data?.messages?.[0];
    throw new TradeError('ESPN_REJECTED', reason ? `ESPN said: ${String(reason).slice(0, 200)}` : `ESPN rejected this (${res.status}).`);
  }
  return { action: req.action, tradeId: req.action === 'propose' ? data?.id ?? null : req.tradeId };
}

export async function getStatus(leagueId) {
  const ctx = await loadLeague(leagueId);
  return { teamId: ctx.myTeam.id, teamName: ctx.myTeam.name };
}

// What the site's trade screen shows: rosters and this member's open trades.
// Offers are private to the two teams, so they are read with the member's own login.
// Never includes the SWID or owner IDs.
export async function getLeague(leagueId) {
  const { config, data, myTeam } = await loadLeague(leagueId);
  const teams = data.teams.map((t) => ({
    id: t.id,
    name: t.name,
    players: (t.roster?.entries || []).map((e) => ({
      id: e.playerId,
      name: e.playerPoolEntry?.player?.fullName || `Player ${e.playerId}`,
    })),
  }));
  const trades = (data.pendingTransactions || [])
    .filter((t) => t.type === 'TRADE_PROPOSAL' || t.type === 'TRADE_ACCEPT')
    .map((t) => ({ t, items: (t.items || []).filter((i) => i.type === 'TRADE') }))
    .filter(({ items }) => items.some((i) => i.fromTeamId === myTeam.id || i.toTeamId === myTeam.id))
    .map(({ t, items }) => ({
      id: t.id,
      stage: t.type === 'TRADE_ACCEPT' ? 'review' : 'proposed',
      proposedByMe: t.teamId === myTeam.id,
      processDate: t.processDate ?? null,
      expirationDate: t.expirationDate ?? null,
      items: items.map((i) => ({ playerId: i.playerId, fromTeamId: i.fromTeamId, toTeamId: i.toTeamId })),
    }));
  return { trading: config.trading, leagueName: data.settings?.name || 'ESPN league', teamId: myTeam.id, teams, trades };
}
