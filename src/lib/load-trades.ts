import { prisma } from "./db";
import { createEspnReadClient, EspnApiError } from "./espn/client";
import { leagueHasStoredCredentials, readStoredCredentials } from "./league-store";
import {
  activityTopicCount,
  collectAcceptedTrades,
  ESPN_TRADE_HISTORY_START,
  parseActivityTrades,
  parseDraftPicks,
  parsePlayerNames,
  type CompletedTrade,
} from "./espn/trades";
import { directorySeasons } from "./primary-league";
import type { DirectoryEntry } from "./team-directory";

export type TradeSideView = {
  teamId: number;
  label: string;
  href: string | null;
  abbrev: string;
  name: string;
};

export type TradeRowView = {
  id: string;
  season: number;
  when: string;
  from: TradeSideView;
  to: TradeSideView;
  player: string;
  playerId: number;
  /** Draft slot for this season, such as 4.09. Null when the player was not drafted that year. */
  pick: string | null;
};

export type TradeRead =
  | { state: "ready"; trades: TradeRowView[]; note: string | null }
  | { state: "absent"; message: string }
  | { state: "error"; message: string };

const CACHE_MS = 15 * 60 * 1000;
const PERIOD_CAP = 220;

type SeasonCache = {
  at: number;
  trades: CompletedTrade[];
  names: Map<number, string>;
  picks: Map<number, string>;
  failed: number;
  omitted: number;
};

const seasonCache = new Map<string, SeasonCache>();

function formatWhen(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

type TeamRef = { label: string; href: string | null; abbrev: string; name: string };

function teamIndex(entries: DirectoryEntry[]): Map<string, TeamRef> {
  const map = new Map<string, TeamRef>();
  for (const entry of entries) {
    for (const season of entry.seasons) {
      const team = season.teamName.trim();
      const owner = entry.ownerName.trim();
      const label = owner && team && owner !== team ? `${owner} (${team})` : owner || team || `Team ${season.espnTeamId}`;
      map.set(`${season.season}:${season.espnTeamId}`, {
        label,
        href: `/leagues/${season.leagueId}/teams/${season.espnTeamId}`,
        abbrev: season.abbrev.trim() || team.slice(0, 4).toUpperCase() || String(season.espnTeamId),
        name: team || `Team ${season.espnTeamId}`,
      });
    }
  }
  return map;
}

function side(index: Map<string, TeamRef>, season: number, teamId: number): TradeSideView {
  const known = index.get(`${season}:${teamId}`);
  return {
    teamId,
    label: known?.label ?? `Team ${teamId}`,
    href: known?.href ?? null,
    abbrev: known?.abbrev ?? String(teamId),
    name: known?.name ?? `Team ${teamId}`,
  };
}

function toRows(
  trades: CompletedTrade[],
  names: Map<number, string>,
  picks: Map<string, string>,
  index: Map<string, TeamRef>,
  manager: string,
): TradeRowView[] {
  return trades.flatMap((trade) => {
    const rows = trade.moves.flatMap((move) => {
      const from = side(index, trade.season, move.fromTeamId);
      const to = side(index, trade.season, move.toTeamId);
      return move.playerIds.map((playerId) => ({
        id: `${trade.season}-${trade.id}-${move.fromTeamId}-${move.toTeamId}-${playerId}`,
        season: trade.season,
        when: formatWhen(trade.processedAt),
        from,
        to,
        player: names.get(playerId) ?? `Player ${playerId}`,
        playerId,
        pick: picks.get(`${trade.season}:${playerId}`) ?? null,
      }));
    });
    if (manager !== "all") {
      const labels = rows.flatMap((row) => [row.from.label, row.to.label]);
      if (trade.teamId != null) labels.push(side(index, trade.season, trade.teamId).label);
      if (!labels.some((label) => label === manager || label.startsWith(`${manager} (`))) return [];
    }
    return rows;
  });
}

async function credentialsFor(ids: string[]) {
  for (const id of ids) {
    if (!(await leagueHasStoredCredentials(id))) continue;
    return readStoredCredentials(id);
  }
  return null;
}

async function namesFor(
  client: ReturnType<typeof createEspnReadClient>,
  leagueId: number,
  season: number,
  credentials: NonNullable<Awaited<ReturnType<typeof readStoredCredentials>>>,
  playerIds: number[],
): Promise<Map<number, string>> {
  const names = new Map<number, string>();
  const chunks: number[][] = [];
  for (let index = 0; index < playerIds.length; index += 25) chunks.push(playerIds.slice(index, index + 25));
  for (let index = 0; index < chunks.length; index += 4) {
    const slice = chunks.slice(index, index + 4);
    const pages = await Promise.all(
      slice.map(async (ids) => {
        try {
          return await client.fetchPlayerNames({ leagueId, season, playerIds: ids, credentials });
        } catch {
          return null;
        }
      }),
    );
    for (const page of pages) {
      if (!page) continue;
      for (const [id, name] of parsePlayerNames(page)) names.set(id, name);
    }
  }
  return names;
}

async function picksFor(
  client: ReturnType<typeof createEspnReadClient>,
  leagueId: number,
  season: number,
  credentials: NonNullable<Awaited<ReturnType<typeof readStoredCredentials>>>,
): Promise<Map<number, string>> {
  try {
    return parseDraftPicks(await client.fetchDraftDetail({ leagueId, season, credentials }));
  } catch (error) {
    if (error instanceof EspnApiError && (error.status === 401 || error.status === 403)) throw error;
    return new Map();
  }
}

async function seasonTrades(
  leagueRowId: string,
  espnLeagueId: number,
  season: number,
  periods: number,
  credentials: NonNullable<Awaited<ReturnType<typeof readStoredCredentials>>>,
): Promise<SeasonCache> {
  const key = `v3:${espnLeagueId}:${season}:${periods}`;
  const cached = seasonCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached;
  const client = createEspnReadClient();
  const collected = await readSeasonTrades(client, espnLeagueId, season, periods, credentials);
  const listed = collected.trades.filter((trade) => trade.playersListed);
  const playerIds = [...new Set(listed.flatMap((trade) => trade.moves.flatMap((move) => move.playerIds)))];
  const [names, picks] = await Promise.all([
    namesFor(client, espnLeagueId, season, credentials, playerIds),
    picksFor(client, espnLeagueId, season, credentials),
  ]);
  const fresh = {
    at: Date.now(),
    trades: listed,
    names,
    picks,
    failed: collected.failed,
    omitted: collected.trades.length - listed.length,
  };
  seasonCache.set(key, fresh);
  return fresh;
}

async function readSeasonTrades(
  client: ReturnType<typeof createEspnReadClient>,
  espnLeagueId: number,
  season: number,
  periods: number,
  credentials: NonNullable<Awaited<ReturnType<typeof readStoredCredentials>>>,
): Promise<{ trades: CompletedTrade[]; failed: number }> {
  try {
    const trades: CompletedTrade[] = [];
    for (let offset = 0; offset < 400; offset += 50) {
      const raw = await client.fetchTradeActivity({
        leagueId: espnLeagueId,
        season,
        offset,
        credentials,
      });
      trades.push(...parseActivityTrades(raw, season));
      if (activityTopicCount(raw) < 50) break;
    }
    if (trades.length > 0) return { trades, failed: 0 };
  } catch (error) {
    if (!(error instanceof EspnApiError) || error.status !== 404) throw error;
  }

  return collectAcceptedTrades({
    season,
    periods,
    fetchPeriod: (scoringPeriodId) =>
      client.fetchAcceptedTrades({
        leagueId: espnLeagueId,
        season,
        scoringPeriodId,
        credentials,
      }),
  });
}

export async function loadLeagueTrades(input: {
  season: string;
  manager: string;
  sample: boolean;
  entries: DirectoryEntry[];
}): Promise<TradeRead> {
  if (input.sample) {
    return { state: "absent", message: "Sample leagues do not include ESPN trades." };
  }

  const leagues = await prisma.league.findMany({
    where: { dataSource: "espn" },
    orderBy: [{ syncedAt: "desc" }, { season: "desc" }],
    select: {
      id: true,
      espnLeagueId: true,
      season: true,
      dataSource: true,
      latestScoringPeriod: true,
      scoringPeriodId: true,
    },
  });
  const chosen = directorySeasons(leagues);
  if (!chosen) return { state: "absent", message: "Sync a league to read its trades from ESPN." };

  const selected =
    input.season === "all"
      ? chosen.seasons
      : chosen.seasons.filter((league) => String(league.season) === input.season);
  if (selected.length === 0) {
    return { state: "absent", message: "That season is not stored yet." };
  }

  const readable = selected.filter((league) => league.season >= ESPN_TRADE_HISTORY_START);
  const hidden = selected.length - readable.length;
  if (readable.length === 0) {
    return {
      state: "absent",
      message: `ESPN does not return trade history for seasons before ${ESPN_TRADE_HISTORY_START}.`,
    };
  }

  let credentials: Awaited<ReturnType<typeof readStoredCredentials>>;
  try {
    credentials = await credentialsFor(chosen.seasons.map((league) => league.id));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Saved ESPN cookies could not be read.";
    return { state: "error", message };
  }
  if (!credentials) {
    return {
      state: "absent",
      message: "Sync this league with espn_s2 and SWID to read completed trades.",
    };
  }

  const index = teamIndex(input.entries);
  const loaded: CompletedTrade[] = [];
  const names = new Map<number, string>();
  const picks = new Map<string, string>();
  let failed = 0;
  let omitted = 0;
  try {
    for (const league of [...readable].sort((a, b) => b.season - a.season)) {
      const periods = Math.min(
        PERIOD_CAP,
        Math.max(league.latestScoringPeriod, league.scoringPeriodId, 1),
      );
      const season = await seasonTrades(league.id, league.espnLeagueId, league.season, periods, credentials);
      loaded.push(...season.trades);
      for (const [id, name] of season.names) names.set(id, name);
      for (const [id, pick] of season.picks) picks.set(`${league.season}:${id}`, pick);
      failed += season.failed;
      omitted += season.omitted;
    }
  } catch (error) {
    if (error instanceof EspnApiError && (error.status === 401 || error.status === 403)) {
      return {
        state: "error",
        message: "ESPN did not accept the saved cookies. Sync the league again with a fresh espn_s2 and SWID.",
      };
    }
    if (error instanceof EspnApiError) return { state: "error", message: error.message };
    return { state: "error", message: "Trades could not be read from ESPN." };
  }

  const notes = [
    hidden > 0 ? `ESPN does not return trades from seasons before ${ESPN_TRADE_HISTORY_START}.` : null,
    failed > 0 ? "Some days in the season could not be read, so this list may be missing trades." : null,
    omitted > 0 ? "ESPN did not include the players for some trades, so those are left out." : null,
  ].filter((note): note is string => note != null);

  return {
    state: "ready",
    trades: toRows(loaded, names, picks, index, input.manager),
    note: notes.length > 0 ? notes.join(" ") : null,
  };
}
