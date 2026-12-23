import { sanitizeTeamLogoUrl } from "../team-logo";
import { readScoringPeriodDates } from "./scoring-period-dates";
import { positionLabel, proTeamAbbrev, slotLabel, slotSortRank } from "./constants";
import type {
  CategoryStatScore,
  DivisionInfo,
  ParsedLeague,
  ParsedMatchup,
  ParsedRosterPlayer,
  ParsedTeam,
  ScoringItem,
} from "./types";

export class EspnParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EspnParseError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function num(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : fallback;
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function numericRecord(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "number" && Number.isFinite(entry)) out[key] = entry;
  }
  return out;
}

function formatStreak(type: unknown, length: unknown): string {
  const count = num(length, 0);
  const label = str(type).toUpperCase();
  if (count <= 0 || label === "NONE" || label === "") return "—";
  if (label === "WIN") return `W${count}`;
  if (label === "LOSS") return `L${count}`;
  if (label === "TIE") return `T${count}`;
  return "—";
}

function teamDisplayName(team: Record<string, unknown>): string {
  const name = str(team.name).trim();
  if (name) return name;
  const combined = `${str(team.location)} ${str(team.nickname)}`.trim();
  return combined || `Team ${num(team.id)}`;
}

function memberName(member: Record<string, unknown> | undefined): string | null {
  if (!member) return null;
  const full = `${str(member.firstName).trim()} ${str(member.lastName).trim()}`.trim();
  if (full) return full;
  const display = str(member.displayName).trim();
  return display || null;
}

function ownerName(team: Record<string, unknown>, members: Record<string, unknown>[]): string {
  const ids = ownerIds(team);
  const ownerId = ids[0] ?? "";
  const member = members.find((entry) => str(entry.id) === ownerId);
  return memberName(member) ?? "Owner";
}

export function ownerIds(team: Record<string, unknown>): string[] {
  const ids: string[] = [];
  const primary = str(team.primaryOwner).trim();
  if (primary) ids.push(primary);
  if (Array.isArray(team.owners)) {
    for (const id of team.owners) {
      if (typeof id !== "string") continue;
      const trimmed = id.trim();
      if (trimmed && !ids.includes(trimmed)) ids.push(trimmed);
    }
  }
  return ids;
}

function seasonStatLine(player: Record<string, unknown>, season: number): Record<string, number> {
  const stats = Array.isArray(player.stats) ? player.stats.filter(isRecord) : [];
  const rows = stats.filter(
    (row) =>
      num(row.statSourceId) === 0 &&
      num(row.statSplitTypeId) === 0 &&
      num(row.scoringPeriodId) === 0,
  );
  const match =
    rows.find((row) => num(row.seasonId) === season || str(row.externalId) === String(season)) ??
    rows[0];
  return numericRecord(match?.stats);
}

function parseRoster(
  team: Record<string, unknown>,
  season: number,
): ParsedRosterPlayer[] {
  const roster = isRecord(team.roster) ? team.roster : {};
  const entries = Array.isArray(roster.entries) ? roster.entries.filter(isRecord) : [];
  const byPlayer = new Map<number, ParsedRosterPlayer>();

  entries.forEach((entry, index) => {
    const pool = isRecord(entry.playerPoolEntry) ? entry.playerPoolEntry : {};
    const player = isRecord(pool.player) ? pool.player : {};
    const espnPlayerId = num(entry.playerId ?? player.id, NaN);
    if (!Number.isFinite(espnPlayerId)) return;
    const lineupSlotId = num(entry.lineupSlotId, NaN);
    if (!Number.isFinite(lineupSlotId)) return;
    const fullName = str(player.fullName).trim() || `Player ${espnPlayerId}`;
    const eligible = Array.isArray(player.eligibleSlots)
      ? player.eligibleSlots.map((slot) => num(slot, NaN)).filter((slot) => Number.isFinite(slot))
      : [];
    const parsed: ParsedRosterPlayer = {
      espnPlayerId,
      fullName,
      lineupSlotId,
      slotLabel: slotLabel(lineupSlotId),
      positionLabel: positionLabel(num(player.defaultPositionId, -1)),
      proTeamId: num(player.proTeamId),
      proTeamAbbrev: proTeamAbbrev(num(player.proTeamId)),
      injuryStatus: str(player.injuryStatus || entry.injuryStatus, "ACTIVE") || "ACTIVE",
      acquisitionType: str(entry.acquisitionType).trim() || null,
      seasonStats: seasonStatLine(player, season),
      eligibleSlots: eligible,
      sortOrder: slotSortRank(lineupSlotId) * 1000 + index,
    };
    const existing = byPlayer.get(espnPlayerId);
    if (!existing || parsed.sortOrder < existing.sortOrder) byPlayer.set(espnPlayerId, parsed);
  });

  return [...byPlayer.values()].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName),
  );
}

function parseScoreByStat(value: unknown): Record<string, CategoryStatScore> {
  if (!isRecord(value)) return {};
  const out: Record<string, CategoryStatScore> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!isRecord(entry)) continue;
    const result = str(entry.result).toUpperCase();
    out[key] = {
      score: num(entry.score),
      result: result === "WIN" || result === "LOSS" || result === "TIE" ? result : null,
      ineligible: entry.ineligible === true,
    };
  }
  return out;
}

function sideTeamId(side: unknown): number | null {
  if (!isRecord(side) || side.teamId === undefined || side.teamId === null) return null;
  const id = num(side.teamId, NaN);
  return Number.isFinite(id) && id > 0 ? id : null;
}

function parseSideScore(side: unknown): {
  totalPoints: number;
  wins: number;
  losses: number;
  ties: number;
  scoreByStat: Record<string, CategoryStatScore>;
  pointsByPeriod: Record<string, number>;
} {
  if (!isRecord(side)) {
    return {
      totalPoints: 0,
      wins: 0,
      losses: 0,
      ties: 0,
      scoreByStat: {},
      pointsByPeriod: {},
    };
  }
  const cumulative = isRecord(side.cumulativeScore) ? side.cumulativeScore : {};
  return {
    totalPoints: num(side.totalPoints),
    wins: num(cumulative.wins),
    losses: num(cumulative.losses),
    ties: num(cumulative.ties),
    scoreByStat: parseScoreByStat(cumulative.scoreByStat),
    pointsByPeriod: numericRecord(side.pointsByScoringPeriod),
  };
}

function parseMatchups(schedule: unknown): ParsedMatchup[] {
  if (!Array.isArray(schedule)) return [];
  const seen = new Set<number>();
  const matchups: ParsedMatchup[] = [];
  for (const entry of schedule) {
    if (!isRecord(entry)) continue;
    const homeTeamEspnId = sideTeamId(entry.home);
    if (homeTeamEspnId === null) continue;
    const awayTeamEspnId = sideTeamId(entry.away);
    const matchupPeriodId = num(entry.matchupPeriodId);
    const espnMatchupId = Number.isFinite(num(entry.id, NaN))
      ? num(entry.id)
      : matchupPeriodId * 1000 + homeTeamEspnId;
    if (seen.has(espnMatchupId)) continue;
    seen.add(espnMatchupId);
    const home = parseSideScore(entry.home);
    const away = parseSideScore(entry.away);
    matchups.push({
      espnMatchupId,
      matchupPeriodId,
      winner: str(entry.winner, "UNDECIDED") || "UNDECIDED",
      playoffTierType: str(entry.playoffTierType).trim() || null,
      homeTeamEspnId,
      awayTeamEspnId,
      homeTotalPoints: home.totalPoints,
      awayTotalPoints: away.totalPoints,
      homeCategoryWins: home.wins,
      homeCategoryLosses: home.losses,
      homeCategoryTies: home.ties,
      awayCategoryWins: away.wins,
      awayCategoryLosses: away.losses,
      awayCategoryTies: away.ties,
      homeScoreByStat: home.scoreByStat,
      awayScoreByStat: away.scoreByStat,
      homePointsByPeriod: home.pointsByPeriod,
      awayPointsByPeriod: away.pointsByPeriod,
    });
  }
  return matchups;
}

function errorType(body: unknown): string {
  if (!isRecord(body) || !Array.isArray(body.details)) return "";
  const detail = body.details.find(isRecord);
  return detail ? str(detail.type) : "";
}

export function espnErrorMessage(status: number, body: unknown): string {
  const type = errorType(body);
  if (status === 401 || type === "AUTH_LEAGUE_NOT_VISIBLE") {
    return "This ESPN league is private. Enter espn_s2 and SWID from a league member who is signed in at espn.com.";
  }
  if (status === 404 || type === "GENERAL_NOT_FOUND") {
    return "ESPN could not find that baseball league for the season you entered.";
  }
  return `ESPN returned status ${status}.`;
}

export function mergeMatchupScores(base: unknown, periodResponses: unknown[]): unknown {
  if (!isRecord(base) || !Array.isArray(base.schedule)) return base;
  const byId = new Map<number, { home?: Record<string, unknown>; away?: Record<string, unknown> }>();
  for (const response of periodResponses) {
    if (!isRecord(response) || !Array.isArray(response.schedule)) continue;
    for (const matchup of response.schedule) {
      if (!isRecord(matchup)) continue;
      const id = num(matchup.id, NaN);
      if (!Number.isFinite(id)) continue;
      byId.set(id, {
        home: isRecord(matchup.home) ? matchup.home : undefined,
        away: isRecord(matchup.away) ? matchup.away : undefined,
      });
    }
  }

  const schedule = base.schedule.map((matchup) => {
    if (!isRecord(matchup)) return matchup;
    const extra = byId.get(num(matchup.id, NaN));
    if (!extra) return matchup;
    return {
      ...matchup,
      home: mergeSide(matchup.home, extra.home),
      away: mergeSide(matchup.away, extra.away),
    };
  });
  return { ...base, schedule };
}

function mergeSide(baseSide: unknown, extraSide: Record<string, unknown> | undefined): unknown {
  if (!isRecord(baseSide) || !extraSide) return baseSide;
  const extraScore = isRecord(extraSide.cumulativeScore) ? extraSide.cumulativeScore : null;
  if (!extraScore || extraScore.scoreByStat === undefined || extraScore.scoreByStat === null) {
    return baseSide;
  }
  const baseScore = isRecord(baseSide.cumulativeScore) ? baseSide.cumulativeScore : {};
  return {
    ...baseSide,
    cumulativeScore: { ...baseScore, scoreByStat: extraScore.scoreByStat },
  };
}

export function parseLeagueResponse(raw: unknown): ParsedLeague {
  if (!isRecord(raw)) {
    throw new EspnParseError("ESPN response was not a league object.");
  }
  const teamsRaw = Array.isArray(raw.teams) ? raw.teams.filter(isRecord) : [];
  if (teamsRaw.length === 0) {
    throw new EspnParseError("ESPN response did not include teams.");
  }

  const settings = isRecord(raw.settings) ? raw.settings : {};
  const scoringSettings = isRecord(settings.scoringSettings) ? settings.scoringSettings : {};
  const scheduleSettings = isRecord(settings.scheduleSettings) ? settings.scheduleSettings : {};
  const status = isRecord(raw.status) ? raw.status : {};
  const members = Array.isArray(raw.members) ? raw.members.filter(isRecord) : [];
  const season = num(raw.seasonId, NaN);
  if (!Number.isFinite(season)) {
    throw new EspnParseError("ESPN response did not include a season.");
  }

  const divisions: DivisionInfo[] = Array.isArray(scheduleSettings.divisions)
    ? scheduleSettings.divisions.filter(isRecord).map((division) => ({
        id: num(division.id),
        name: str(division.name).trim() || `Division ${num(division.id)}`,
        size: num(division.size),
      }))
    : [];
  const divisionNames = new Map(divisions.map((division) => [division.id, division.name]));

  const scoringItems: ScoringItem[] = Array.isArray(scoringSettings.scoringItems)
    ? scoringSettings.scoringItems.filter(isRecord).flatMap((item) => {
        const statId = num(item.statId, NaN);
        if (!Number.isFinite(statId)) return [];
        return [
          {
            statId,
            points: num(item.points),
            isReverseItem: item.isReverseItem === true,
          },
        ];
      })
    : [];

  const teams: ParsedTeam[] = teamsRaw.map((team) => {
    const divisionId = team.divisionId === undefined || team.divisionId === null ? null : num(team.divisionId);
    const record = isRecord(team.record) && isRecord(team.record.overall) ? team.record.overall : {};
    const abbrev = str(team.abbrev).trim() || teamDisplayName(team).slice(0, 4).toUpperCase();
    return {
      espnTeamId: num(team.id),
      name: teamDisplayName(team),
      abbrev,
      ownerName: ownerName(team, members),
      ownerIds: ownerIds(team),
      logoUrl: sanitizeTeamLogoUrl(team.logo),
      divisionId,
      divisionName: divisionId === null ? null : (divisionNames.get(divisionId) ?? null),
      wins: num(record.wins),
      losses: num(record.losses),
      ties: num(record.ties),
      pointsFor: num(record.pointsFor),
      pointsAgainst: num(record.pointsAgainst),
      percentage: num(record.percentage),
      gamesBack: num(record.gamesBack),
      streak: formatStreak(record.streakType, record.streakLength),
      playoffSeed:
        team.playoffSeed === undefined || team.playoffSeed === null ? null : num(team.playoffSeed),
      waiverRank: team.waiverRank === undefined || team.waiverRank === null ? null : num(team.waiverRank),
      rankCalculatedFinal:
        team.rankCalculatedFinal === undefined || team.rankCalculatedFinal === null
          ? null
          : num(team.rankCalculatedFinal),
      seasonPoints: num(team.points),
      valuesByStat: numericRecord(team.valuesByStat),
      roster: parseRoster(team, season),
    };
  });

  return {
    espnLeagueId: num(raw.id),
    season,
    name: str(settings.name).trim() || `League ${num(raw.id)}`,
    scoringType: str(scoringSettings.scoringType, "UNKNOWN") || "UNKNOWN",
    isPublic: settings.isPublic === true,
    size: num(settings.size, teams.length),
    currentMatchupPeriod: num(status.currentMatchupPeriod, 1),
    latestScoringPeriod: num(status.latestScoringPeriod),
    scoringPeriodId: num(raw.scoringPeriodId),
    matchupPeriodCount: num(scheduleSettings.matchupPeriodCount),
    scoringItems,
    divisions,
    scoringPeriodDates: readScoringPeriodDates(raw.scoringPeriodDates),
    teams,
    matchups: parseMatchups(raw.schedule),
  };
}
