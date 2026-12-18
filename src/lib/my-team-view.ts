import { slotLabel } from "./espn/constants";
import { formatStatValue, rankTeams } from "./espn/format";
import { formatPoints, injuryPresentation, teamNameAbbrev } from "./present";

const PITCHER_SLOTS = new Set([13, 14, 15]);
const HITTER_SLOTS = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 19]);
const PITCHER_POSITIONS = new Set(["P", "SP", "RP"]);
const ELIGIBLE_SHOWN = [0, 1, 2, 3, 4, 8, 9, 10, 5, 11, 14, 15, 13];

export const BATTING_COLUMNS = [
  { key: "hab", label: "H/AB" },
  { key: "r", label: "R", statId: 20 },
  { key: "hr", label: "HR", statId: 5 },
  { key: "rbi", label: "RBI", statId: 21 },
  { key: "bb", label: "BB", statId: 10 },
  { key: "sb", label: "SB", statId: 23 },
  { key: "obp", label: "OBP", statId: 17 },
  { key: "slg", label: "SLG", statId: 9 },
] as const;

export const PITCHING_COLUMNS = [
  { key: "ip", label: "IP" },
  { key: "h", label: "H", statId: 37 },
  { key: "er", label: "ER", statId: 45 },
  { key: "bb", label: "BB", statId: 39 },
  { key: "k", label: "K", statId: 48 },
  { key: "w", label: "W", statId: 53 },
  { key: "sv", label: "SV", statId: 57 },
  { key: "era", label: "ERA", statId: 47 },
  { key: "whip", label: "WHIP", statId: 41 },
] as const;

export type RosterPlayer = {
  espnPlayerId: number;
  fullName: string;
  lineupSlotId: number;
  slotLabel: string;
  positionLabel: string;
  proTeamAbbrev: string;
  injuryStatus: string;
  eligibleSlots: number[];
  seasonStats: Record<string, number>;
  sortOrder: number;
};

export type TeamMatchup = {
  matchupPeriodId: number;
  winner: string;
  homeTeamEspnId: number;
  awayTeamEspnId: number | null;
  homeTotalPoints: number;
  awayTotalPoints: number;
  homeCategoryWins: number;
  homeCategoryLosses: number;
  homeCategoryTies: number;
  awayCategoryWins: number;
  awayCategoryLosses: number;
  awayCategoryTies: number;
};

export type StandingTeam = {
  espnTeamId: number;
  wins: number;
  percentage: number;
  pointsFor: number;
  seasonPoints: number;
  rankCalculatedFinal: number | null;
};

export type NamedTeam = {
  espnTeamId: number;
  name: string;
  abbrev: string;
};

export type LastMatchupSide = {
  espnTeamId: number;
  name: string;
  abbrev: string;
  href: string | null;
  score: string;
  won: boolean;
};

export type LastMatchupView = {
  period: number;
  sides: LastMatchupSide[];
};

export type ScheduleRow = {
  period: number;
  opponentName: string;
  opponentHref: string | null;
  result: "Win" | "Loss" | "Tie" | "Pending";
  score: string;
};

export function readSlotList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is number => typeof item === "number" && Number.isFinite(item));
}

export function espnTeamUrl(leagueId: number, season: number, teamId: number): string {
  const url = new URL("https://fantasy.espn.com/baseball/team");
  url.searchParams.set("leagueId", String(leagueId));
  url.searchParams.set("seasonId", String(season));
  url.searchParams.set("teamId", String(teamId));
  return url.toString();
}

export function standingPlace(teams: StandingTeam[], teamId: number, scoringType: string): number | null {
  const finals = teams.some((team) => (team.rankCalculatedFinal ?? 0) >= 1);
  if (finals) {
    const place = teams.find((team) => team.espnTeamId === teamId)?.rankCalculatedFinal ?? 0;
    return place >= 1 ? place : null;
  }
  const index = rankTeams(teams, scoringType).findIndex((team) => team.espnTeamId === teamId);
  return index === -1 ? null : index + 1;
}

export function waiverLabel(rank: number | null, size: number): string | null {
  if (rank == null || rank < 1 || size < 1) return null;
  return `Waiver order (${rank} of ${size})`;
}

export function periodIsDecided(
  matchups: { matchupPeriodId: number; winner: string }[],
  period: number,
): boolean {
  const rows = matchups.filter((matchup) => matchup.matchupPeriodId === period);
  if (rows.length === 0) return true;
  return rows.every((matchup) => matchup.winner === "HOME" || matchup.winner === "AWAY" || matchup.winner === "TIE");
}

export function lineupPeriodLabel(input: {
  currentMatchupPeriod: number;
  matchupPeriodCount: number;
  currentPeriodDecided: boolean;
}): string {
  const { currentMatchupPeriod, matchupPeriodCount, currentPeriodDecided } = input;
  if (currentMatchupPeriod < 1) return "Offseason";
  if (matchupPeriodCount > 0 && currentMatchupPeriod > matchupPeriodCount) return "Offseason";
  if (currentPeriodDecided && matchupPeriodCount > 0 && currentMatchupPeriod >= matchupPeriodCount) {
    return "Offseason";
  }
  return `Week ${currentMatchupPeriod}`;
}

function pointsLeague(scoringType: string): boolean {
  return scoringType === "H2H_POINTS" || scoringType === "POINTS";
}

function sideScore(matchup: TeamMatchup, teamId: number, scoringType: string): string {
  const home = matchup.homeTeamEspnId === teamId;
  if (pointsLeague(scoringType)) {
    return formatPoints(home ? matchup.homeTotalPoints : matchup.awayTotalPoints);
  }
  const wins = home ? matchup.homeCategoryWins : matchup.awayCategoryWins;
  const losses = home ? matchup.homeCategoryLosses : matchup.awayCategoryLosses;
  const ties = home ? matchup.homeCategoryTies : matchup.awayCategoryTies;
  return `${wins}-${losses}-${ties}`;
}

function sideWon(matchup: TeamMatchup, teamId: number): boolean {
  if (matchup.winner === "HOME") return matchup.homeTeamEspnId === teamId;
  if (matchup.winner === "AWAY") return matchup.awayTeamEspnId === teamId;
  return false;
}

function involves(matchup: TeamMatchup, teamId: number): boolean {
  return matchup.homeTeamEspnId === teamId || matchup.awayTeamEspnId === teamId;
}

function decided(matchup: TeamMatchup): boolean {
  return matchup.winner === "HOME" || matchup.winner === "AWAY" || matchup.winner === "TIE";
}

export function lastMatchupView(input: {
  matchups: TeamMatchup[];
  teamId: number;
  leagueId: string;
  scoringType: string;
  teams: NamedTeam[];
}): LastMatchupView | null {
  const mine = input.matchups.filter((matchup) => involves(matchup, input.teamId));
  if (mine.length === 0) return null;
  const finished = mine.filter(decided);
  const pool = finished.length > 0 ? finished : mine;
  const matchup = pool.reduce((best, item) => (item.matchupPeriodId >= best.matchupPeriodId ? item : best));
  const byId = new Map(input.teams.map((team) => [team.espnTeamId, team]));
  const opponentId = matchup.homeTeamEspnId === input.teamId ? matchup.awayTeamEspnId : matchup.homeTeamEspnId;
  const sides = [opponentId, input.teamId]
    .filter((id): id is number => id != null)
    .map((id) => {
      const team = byId.get(id);
      const name = team?.name ?? `Team ${id}`;
      return {
        espnTeamId: id,
        name,
        abbrev: team?.abbrev.trim() || teamNameAbbrev(name),
        href: id === input.teamId ? null : `/leagues/${input.leagueId}/teams/${id}`,
        score: sideScore(matchup, id, input.scoringType),
        won: sideWon(matchup, id),
      };
    });
  return { period: matchup.matchupPeriodId, sides };
}

export function scheduleForTeam(input: {
  matchups: TeamMatchup[];
  teamId: number;
  leagueId: string;
  scoringType: string;
  teams: NamedTeam[];
}): ScheduleRow[] {
  const byId = new Map(input.teams.map((team) => [team.espnTeamId, team]));
  return input.matchups
    .filter((matchup) => involves(matchup, input.teamId))
    .sort((a, b) => a.matchupPeriodId - b.matchupPeriodId || a.homeTeamEspnId - b.homeTeamEspnId)
    .map((matchup) => {
      const opponentId = matchup.homeTeamEspnId === input.teamId ? matchup.awayTeamEspnId : matchup.homeTeamEspnId;
      const opponent = opponentId == null ? null : byId.get(opponentId);
      let result: ScheduleRow["result"] = "Pending";
      if (matchup.winner === "TIE") result = "Tie";
      else if (sideWon(matchup, input.teamId)) result = "Win";
      else if (decided(matchup)) result = "Loss";
      return {
        period: matchup.matchupPeriodId,
        opponentName: opponent?.name ?? "Bye",
        opponentHref: opponent ? `/leagues/${input.leagueId}/teams/${opponent.espnTeamId}` : null,
        result,
        score: sideScore(matchup, input.teamId, input.scoringType),
      };
    });
}

export function rosterGroup(player: Pick<RosterPlayer, "lineupSlotId" | "positionLabel" | "seasonStats">): "batters" | "pitchers" {
  if (PITCHER_SLOTS.has(player.lineupSlotId)) return "pitchers";
  if (HITTER_SLOTS.has(player.lineupSlotId)) return "batters";
  if (PITCHER_POSITIONS.has(player.positionLabel)) return "pitchers";
  const pitching = player.seasonStats["34"] !== undefined || player.seasonStats["47"] !== undefined;
  const hitting = player.seasonStats["0"] !== undefined || player.seasonStats["1"] !== undefined;
  if (pitching && !hitting) return "pitchers";
  return "batters";
}

export function groupRoster(players: RosterPlayer[]): { batters: RosterPlayer[]; pitchers: RosterPlayer[] } {
  const sorted = [...players].sort((a, b) => a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName));
  return {
    batters: sorted.filter((player) => rosterGroup(player) === "batters"),
    pitchers: sorted.filter((player) => rosterGroup(player) === "pitchers"),
  };
}

export function eligiblePositions(slots: number[], fallback: string): string {
  const have = new Set(slots);
  const labels: string[] = [];
  for (const slot of ELIGIBLE_SHOWN) {
    if (!have.has(slot)) continue;
    const label = slotLabel(slot);
    if (!labels.includes(label)) labels.push(label);
  }
  if (labels.length > 0) return labels.join(", ");
  return fallback || "—";
}

export function playerMeta(player: Pick<RosterPlayer, "proTeamAbbrev" | "eligibleSlots" | "positionLabel" | "injuryStatus">): string {
  const positions = eligiblePositions(player.eligibleSlots, player.positionLabel);
  const club = player.proTeamAbbrev || "FA";
  const injury = injuryPresentation(player.injuryStatus);
  if (player.injuryStatus === "ACTIVE") return `${club} ${positions}`;
  return `${club} ${positions} · ${injury.text}`;
}

function counting(stats: Record<string, number>, statId: number): string {
  const value = stats[String(statId)];
  if (value === undefined) return "—";
  return formatStatValue(statId, value);
}

export function hitsAtBats(stats: Record<string, number>): string {
  if (stats["1"] === undefined && stats["0"] === undefined) return "—";
  const hits = stats["1"] === undefined ? "—" : formatStatValue(1, stats["1"]);
  const atBats = stats["0"] === undefined ? "—" : formatStatValue(0, stats["0"]);
  return `${hits}/${atBats}`;
}

export function inningsPitched(stats: Record<string, number>): string {
  const outs = stats["34"];
  if (outs === undefined || !Number.isFinite(outs)) return "—";
  const whole = Math.trunc(outs / 3);
  const remainder = Math.abs(Math.trunc(outs) % 3);
  return `${whole}.${remainder}`;
}

export function battingCells(stats: Record<string, number>): string[] {
  return BATTING_COLUMNS.map((column) => {
    if (column.key === "hab") return hitsAtBats(stats);
    return counting(stats, column.statId);
  });
}

export function pitchingCells(stats: Record<string, number>): string[] {
  return PITCHING_COLUMNS.map((column) => {
    if (column.key === "ip") return inningsPitched(stats);
    return counting(stats, column.statId);
  });
}
