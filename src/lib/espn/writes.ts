/**
 * Write boundary. This module never calls the network.
 *
 * Reads belong in client.ts and only use lm-api-reads.fantasy.espn.com.
 * A later change can POST the body from buildLineupTransactionBody to
 * leagueWriteUrl, using the per-league encrypted espn_s2 and SWID. Until
 * then executeEspnWrite throws, so nothing in the app can send a write.
 *
 * Community captures of ESPN's web client (not verified live by this app)
 * show one POST per change to
 * https://lm-api-writes.fantasy.espn.com/apis/v3/games/flb/seasons/{season}/segments/0/leagues/{leagueId}/transactions/
 * with cookies espn_s2 and SWID, plus headers
 * x-fantasy-platform: espn-fantasy-web and x-fantasy-source: kona.
 * The body is a single transaction object. ESPN rejects unknown fields.
 * Baseball lineup slot ids are the ones in constants.ts.
 *
 * Observed transaction types, left unimplemented:
 * - ROSTER / FUTURE_ROSTER with LINEUP items (fromLineupSlotId, toLineupSlotId)
 * - FREEAGENT with ADD and DROP items
 * - WAIVER with bidAmount
 * - TRADE_PROPOSAL with TRADE items that name both team ids, plus an expiration
 * - TRADE_ACCEPT, TRADE_DECLINE, and executionType CANCEL for withdraw
 */
export const ESPN_WRITES_ENABLED = false;

export interface LineupMoveItem {
  playerId: number;
  type: "LINEUP";
  fromLineupSlotId: number;
  toLineupSlotId: number;
}

export interface LineupTransactionBody {
  isLeagueManager: false;
  teamId: number;
  type: "ROSTER" | "FUTURE_ROSTER";
  scoringPeriodId: number;
  executionType: "EXECUTE";
  items: LineupMoveItem[];
}

export interface TradeProposalItem {
  type: "TRADE";
  playerId: number;
  fromTeamId: number;
  toTeamId: number;
}

export interface TradeProposalBody {
  isLeagueManager: false;
  type: "TRADE_PROPOSAL";
  executionType: "PROPOSE";
  teamId: number;
  items: TradeProposalItem[];
}

export function buildLineupTransactionBody(input: {
  teamId: number;
  scoringPeriodId: number;
  future: boolean;
  moves: LineupMoveItem[];
}): LineupTransactionBody {
  return {
    isLeagueManager: false,
    teamId: input.teamId,
    type: input.future ? "FUTURE_ROSTER" : "ROSTER",
    scoringPeriodId: input.scoringPeriodId,
    executionType: "EXECUTE",
    items: input.moves.map((move) => ({ ...move })),
  };
}

export class EspnWritesDisabledError extends Error {
  constructor() {
    super("ESPN writes are disabled in this build");
    this.name = "EspnWritesDisabledError";
  }
}

export function executeEspnWrite(): never {
  throw new EspnWritesDisabledError();
}
