// Browser-only helper for fbanon.com. Call it from client components.
// The Chrome Web Store assigns a new ID when you publish, so set the env var then.
const EXTENSION_ID = process.env.NEXT_PUBLIC_FBA_EXTENSION_ID || 'ocnmkppcaeehibdomchpbemppcnipnmi';

export type TradePlayer = { id: number; name: string };
export type OpenTrade = {
  id: string;
  stage: 'proposed' | 'review';
  proposedByMe: boolean;
  processDate: number | string | null;
  expirationDate: number | string | null;
  items: { playerId: number; fromTeamId: number; toTeamId: number }[];
};
export type TradeLeague = {
  ok: true;
  trading: boolean;
  leagueName: string;
  teamId: number;
  teams: { id: number; name: string; players: TradePlayer[] }[];
  trades: OpenTrade[];
};

export type TradeRequest =
  | { action: 'propose'; leagueId: number; withTeamId: number; send: number[]; receive: number[]; comment?: string; expiresInDays?: number }
  | { action: 'accept' | 'decline' | 'cancel'; leagueId: number; tradeId: string };

export type Failure = { ok: false; code: string; message: string };
export type TradeResult = { ok: true; action: TradeRequest['action']; tradeId: string | null } | Failure;
export type StatusResult = { ok: true; teamId: number; teamName: string } | Failure;

type ExtensionRuntime = {
  sendMessage?: (id: string, message: unknown, reply: (response: unknown) => void) => void;
  lastError?: { message?: string };
};

const NOT_INSTALLED: Failure = { ok: false, code: 'NOT_INSTALLED', message: 'Install the FBA Trades extension in desktop Chrome.' };

function call<T>(message: unknown): Promise<T | Failure> {
  return new Promise((resolve) => {
    const runtime = (globalThis as { chrome?: { runtime?: ExtensionRuntime } }).chrome?.runtime;
    if (!runtime?.sendMessage) return resolve(NOT_INSTALLED);
    runtime.sendMessage(EXTENSION_ID, message, (response) => {
      const error = runtime.lastError?.message;
      if (response !== undefined && !error) return resolve(response as T);
      if (error?.includes('Receiving end does not exist')) return resolve(NOT_INSTALLED);
      // The extension stopped mid-request, so the trade may or may not have gone through.
      resolve({ ok: false, code: 'UNKNOWN_RESULT', message: 'Check Pending Moves on ESPN before trying again.' });
    });
  });
}

export const isExtensionInstalled = async () => (await call<{ ok: true; version: string }>({ type: 'ping' })).ok;

/** Which team the member's ESPN login owns. Codes to handle: NOT_INSTALLED, ESPN_LOGGED_OUT, NOT_A_MEMBER. */
export const getEspnStatus = (leagueId: number) => call<StatusResult>({ type: 'status', leagueId }) as Promise<StatusResult>;

/** Rosters and the member's open trades. Also: LEAGUE_NOT_ALLOWED, and BAD_REQUEST from an outdated extension. */
export const getTradeLeague = (leagueId: number) => call<TradeLeague>({ type: 'league', leagueId }) as Promise<TradeLeague | Failure>;

/** Opens the extension's confirm window. Re-sync from ESPN afterward; never trust this result as the source of truth. */
export const sendTrade = (trade: TradeRequest) => call<TradeResult>({ type: 'trade', trade }) as Promise<TradeResult>;
