export type TradeMove = {
  fromTeamId: number;
  toTeamId: number;
  playerIds: number[];
};

export type CompletedTrade = {
  id: string;
  season: number;
  processedAt: string | null;
  scoringPeriodId: number | null;
  /** The team ESPN attached when it left the player list empty. */
  teamId: number | null;
  moves: TradeMove[];
  playersListed: boolean;
};

/** Seasons before 2018 are served from leagueHistory, which does not include transactions. */
export const ESPN_TRADE_HISTORY_START = 2018;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function finiteNumber(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function epochToIso(value: unknown): string | null {
  const parsed = finiteNumber(value);
  if (parsed === null || parsed <= 0) return null;
  const ms = parsed < 10_000_000_000 ? parsed * 1000 : parsed;
  return new Date(ms).toISOString();
}

function movesFromItems(items: unknown[]): TradeMove[] {
  const groups = new Map<string, TradeMove>();
  for (const item of items) {
    if (!isRecord(item)) continue;
    const type = str(item.type).toUpperCase();
    if (type && type !== "TRADE") continue;
    const playerId = finiteNumber(item.playerId);
    const fromTeamId = finiteNumber(item.fromTeamId);
    const toTeamId = finiteNumber(item.toTeamId);
    if (playerId === null || fromTeamId === null || toTeamId === null) continue;
    const key = `${fromTeamId}:${toTeamId}`;
    const existing = groups.get(key);
    if (existing) existing.playerIds.push(playerId);
    else groups.set(key, { fromTeamId, toTeamId, playerIds: [playerId] });
  }
  return [...groups.values()];
}

function parseTrade(value: unknown, season: number): CompletedTrade | null {
  if (!isRecord(value)) return null;
  if (str(value.type).toUpperCase() !== "TRADE_ACCEPT") return null;
  const status = str(value.status).toUpperCase();
  if (status && status !== "EXECUTED") return null;
  const id =
    typeof value.id === "number" && Number.isFinite(value.id) ? String(value.id) : str(value.id).trim();
  if (!id) return null;
  const moves = Array.isArray(value.items) ? movesFromItems(value.items) : [];
  return {
    id,
    season,
    processedAt: epochToIso(value.processDate ?? value.proposedDate),
    scoringPeriodId: finiteNumber(value.scoringPeriodId),
    teamId: finiteNumber(value.teamId),
    moves,
    playersListed: moves.length > 0,
  };
}

export function parseAcceptedTrades(raw: unknown, season: number): CompletedTrade[] {
  const root = Array.isArray(raw) ? raw.find(isRecord) : raw;
  const records = Array.isArray(root)
    ? root
    : isRecord(root) && Array.isArray(root.transactions)
      ? root.transactions
      : [];
  return records.flatMap((entry) => {
    const trade = parseTrade(entry, season);
    return trade ? [trade] : [];
  });
}

function movesFromMessages(messages: unknown[]): TradeMove[] {
  const groups = new Map<string, TradeMove>();
  for (const message of messages) {
    if (!isRecord(message) || finiteNumber(message.messageTypeId) !== 244) continue;
    const fromTeamId = finiteNumber(message.from);
    const toTeamId = finiteNumber(message.to);
    const playerId = finiteNumber(message.targetId);
    if (fromTeamId === null || toTeamId === null || playerId === null) continue;
    const key = `${fromTeamId}:${toTeamId}`;
    const existing = groups.get(key);
    if (existing) existing.playerIds.push(playerId);
    else groups.set(key, { fromTeamId, toTeamId, playerIds: [playerId] });
  }
  return [...groups.values()];
}

/** The league activity feed lists every team’s completed trades, with the players included. */
export function parseActivityTrades(raw: unknown, season: number): CompletedTrade[] {
  if (!isRecord(raw) || !Array.isArray(raw.topics)) return [];
  return raw.topics.flatMap((topic) => {
    if (!isRecord(topic) || !Array.isArray(topic.messages)) return [];
    const id = str(topic.id).trim();
    const moves = movesFromMessages(topic.messages);
    if (!id || moves.length === 0) return [];
    return [
      {
        id,
        season,
        processedAt: epochToIso(topic.date),
        scoringPeriodId: null,
        teamId: null,
        moves,
        playersListed: true,
      },
    ];
  });
}

export function activityTopicCount(raw: unknown): number {
  return isRecord(raw) && Array.isArray(raw.topics) ? raw.topics.length : 0;
}

/** Draft slot for a player taken in that season, as round.pick (4.09). */
export function parseDraftPicks(raw: unknown): Map<number, string> {
  const root = Array.isArray(raw) ? raw.find(isRecord) : raw;
  const detail = isRecord(root) && isRecord(root.draftDetail) ? root.draftDetail : null;
  const picks = detail && Array.isArray(detail.picks) ? detail.picks : [];
  const slots = new Map<number, string>();
  for (const pick of picks) {
    if (!isRecord(pick)) continue;
    const playerId = finiteNumber(pick.playerId);
    const round = finiteNumber(pick.roundId);
    const slot = finiteNumber(pick.roundPickNumber);
    if (playerId === null || playerId <= 0 || round === null || round <= 0 || slot === null || slot <= 0) continue;
    slots.set(playerId, `${round}.${String(slot).padStart(2, "0")}`);
  }
  return slots;
}

export function parsePlayerNames(raw: unknown): Array<[number, string]> {
  if (!isRecord(raw) || !Array.isArray(raw.players)) return [];
  return raw.players.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    const player = isRecord(entry.player) ? entry.player : entry;
    const id = finiteNumber(entry.id) ?? finiteNumber(player.id);
    const name = str(player.fullName).trim();
    if (id === null || !name) return [];
    return [[id, name] as [number, string]];
  });
}

function prefer(current: CompletedTrade, next: CompletedTrade): CompletedTrade {
  if (!current.playersListed && next.playersListed) return next;
  return current;
}

/**
 * Reads every scoring period and keeps one row per accepted trade.
 * A 401 or 403 stops the scan. Other period failures are counted and skipped.
 */
export async function collectAcceptedTrades(input: {
  season: number;
  periods: number;
  fetchPeriod: (scoringPeriodId: number) => Promise<unknown>;
}): Promise<{ trades: CompletedTrade[]; failed: number }> {
  const found = new Map<string, CompletedTrade>();
  const periods = Math.max(0, Math.floor(input.periods));
  let failed = 0;
  const concurrency = 8;

  for (let start = 1; start <= periods; start += concurrency) {
    const slice = Array.from({ length: Math.min(concurrency, periods - start + 1) }, (_, index) => start + index);
    const pages = await Promise.all(
      slice.map(async (scoringPeriodId) => {
        try {
          return { ok: true as const, raw: await input.fetchPeriod(scoringPeriodId) };
        } catch (error) {
          const status = error instanceof Error && "status" in error ? Number(error.status) : 0;
          if (status === 401 || status === 403) throw error;
          if (status === 404) return { ok: true as const, raw: { transactions: [] } };
          return { ok: false as const };
        }
      }),
    );
    for (const page of pages) {
      if (!page.ok) {
        failed += 1;
        continue;
      }
      for (const trade of parseAcceptedTrades(page.raw, input.season)) {
        const existing = found.get(trade.id);
        found.set(trade.id, existing ? prefer(existing, trade) : trade);
      }
    }
  }

  const trades = [...found.values()].sort((a, b) => {
    if (a.processedAt && b.processedAt && a.processedAt !== b.processedAt) {
      return a.processedAt < b.processedAt ? 1 : -1;
    }
    if (a.processedAt && !b.processedAt) return -1;
    if (!a.processedAt && b.processedAt) return 1;
    return a.id.localeCompare(b.id);
  });
  return { trades, failed };
}
