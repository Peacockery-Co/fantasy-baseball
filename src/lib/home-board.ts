import { rankTeams, standingPoints, usesCategoryScores } from "./espn/format";
import { formatPoints, formatRecord, teamNameAbbrev } from "./present";
import { formatWinPercent, ordinal, type DirectoryEntry } from "./team-directory";

export type BoardTeamInput = {
  espnTeamId: number;
  name: string;
  abbrev: string;
  ownerName: string;
  wins: number;
  losses: number;
  ties: number;
  percentage: number;
  pointsFor: number;
  seasonPoints: number;
  rankCalculatedFinal: number | null;
};

export type BoardMatchupInput = {
  espnMatchupId: number;
  winner: string;
  playoffTierType: string | null;
  homeTeamEspnId: number;
  awayTeamEspnId: number | null;
  homeTotalPoints: number;
  awayTotalPoints: number;
  homeCategoryWins: number;
  awayCategoryWins: number;
};

export type BoardTeam = {
  rank: number | null;
  espnTeamId: number;
  name: string;
  ownerName: string;
  abbrev: string;
  href: string;
  record: string;
  wins: number;
  losses: number;
  ties: number;
  percentage: number;
  pointsLabel: string;
};

export type BoardSide = {
  espnTeamId: number;
  name: string;
  ownerName: string;
  abbrev: string;
  href: string;
  score: string;
  won: boolean;
};

export type BoardMatchup = {
  id: number;
  home: BoardSide;
  away: BoardSide | null;
};

export type Finishers = {
  season: number;
  kind: "final" | "leaders";
  places: {
    place: number;
    label: string;
    teamName: string;
    ownerName: string;
    record: string;
    href: string;
    espnTeamId: number;
  }[];
};

export type LeaderRow = {
  id: string;
  ownerName: string;
  teamName: string;
  href: string;
  stat: string;
  detail: string;
};

export type Leaders = {
  heading: string;
  rows: LeaderRow[];
};

export type MyTeamCard =
  | { state: "guest" }
  | { state: "missing" }
  | {
      state: "ready";
      name: string;
      ownerName: string;
      abbrev: string;
      espnTeamId: number;
      href: string;
      wins: number;
      losses: number;
      ties: number;
      winRate: string;
    };

export type HomeBoard = {
  name: string;
  leagueId: string;
  season: number;
  scoringLabel: string;
  scoringType: string;
  teamCount: number;
  sample: boolean;
  visibility: "Public" | "Private";
  syncedLabel: string;
  weekLabel: string;
  myTeam: MyTeamCard;
  matchups: BoardMatchup[];
  standings: BoardTeam[];
  standingsKind: "record" | "points";
  /** True when the season has a final place, so the table follows that order. */
  finalStandings: boolean;
  finishers: Finishers | null;
  leaders: Leaders;
};

export function standingsKind(scoringType: string): "record" | "points" {
  return scoringType === "ROTO" || scoringType === "POINTS" ? "points" : "record";
}

export function usesFinalStandings(teams: BoardTeamInput[]): boolean {
  return teams.some((team) => (team.rankCalculatedFinal ?? 0) >= 1);
}

function finalPlace(team: BoardTeamInput): number {
  return (team.rankCalculatedFinal ?? 0) >= 1 ? (team.rankCalculatedFinal as number) : 999;
}

export function weekTitle(period: number, matchups: { playoffTierType: string | null }[]): string {
  const playoff =
    matchups.length > 0 &&
    matchups.every((matchup) => matchup.playoffTierType && matchup.playoffTierType !== "NONE");
  return playoff ? "Playoffs" : `Week ${period}`;
}

function abbrevFor(name: string, abbrev: string): string {
  const trimmed = abbrev.trim();
  return trimmed || teamNameAbbrev(name);
}

function teamHref(leagueId: string, espnTeamId: number): string {
  return `/leagues/${leagueId}/teams/${espnTeamId}`;
}

export function currentStandings(teams: BoardTeamInput[], scoringType: string, leagueId: string): BoardTeam[] {
  const finals = usesFinalStandings(teams);
  const ordered = finals
    ? [...teams].sort((a, b) => finalPlace(a) - finalPlace(b) || a.espnTeamId - b.espnTeamId)
    : rankTeams(teams, scoringType);
  return ordered.map((team, index) => ({
    rank: finals ? ((team.rankCalculatedFinal ?? 0) >= 1 ? team.rankCalculatedFinal : null) : index + 1,
    espnTeamId: team.espnTeamId,
    name: team.name,
    ownerName: team.ownerName,
    abbrev: abbrevFor(team.name, team.abbrev),
    href: teamHref(leagueId, team.espnTeamId),
    record: formatRecord(team.wins, team.losses, team.ties),
    wins: team.wins,
    losses: team.losses,
    ties: team.ties,
    percentage: team.percentage,
    pointsLabel: formatPoints(standingPoints(team, scoringType)),
  }));
}

function decided(winner: string): boolean {
  return winner === "HOME" || winner === "AWAY" || winner === "TIE";
}

function scoreText(scoringType: string, points: number, categoryWins: number, winner: string): string {
  if (usesCategoryScores(scoringType)) {
    if (!decided(winner) && categoryWins === 0) return "—";
    return String(categoryWins);
  }
  if (!decided(winner) && points === 0) return "—";
  return points.toFixed(1);
}

export function weekMatchups(
  matchups: BoardMatchupInput[],
  teams: BoardTeamInput[],
  scoringType: string,
  leagueId: string,
): BoardMatchup[] {
  const byId = new Map(teams.map((team) => [team.espnTeamId, team]));
  const side = (espnTeamId: number, score: string, won: boolean): BoardSide => {
    const team = byId.get(espnTeamId);
    const name = team?.name ?? `Team ${espnTeamId}`;
    return {
      espnTeamId,
      name,
      ownerName: team?.ownerName ?? "",
      abbrev: abbrevFor(name, team?.abbrev ?? ""),
      href: teamHref(leagueId, espnTeamId),
      score,
      won,
    };
  };

  return [...matchups]
    .sort((a, b) => a.espnMatchupId - b.espnMatchupId)
    .map((matchup) => ({
      id: matchup.espnMatchupId,
      home: side(
        matchup.homeTeamEspnId,
        scoreText(scoringType, matchup.homeTotalPoints, matchup.homeCategoryWins, matchup.winner),
        matchup.winner === "HOME",
      ),
      away:
        matchup.awayTeamEspnId == null
          ? null
          : side(
              matchup.awayTeamEspnId,
              scoreText(scoringType, matchup.awayTotalPoints, matchup.awayCategoryWins, matchup.winner),
              matchup.winner === "AWAY",
            ),
    }));
}

function placeNumber(place: string): number | null {
  const match = /^(\d+)/.exec(place);
  return match ? Number(match[1]) : null;
}

function finishLabel(kind: Finishers["kind"], place: number): string {
  if (kind === "final") {
    if (place === 1) return "Champion";
    if (place === 2) return "Second";
    if (place === 3) return "Third";
  }
  return ordinal(place);
}

export function topFinishers(entries: DirectoryEntry[], currentSeason: number): Finishers | null {
  const lines = entries.flatMap((entry) => entry.seasons.map((line) => ({ entry, line })));
  if (lines.length === 0) return null;

  const seasons = [...new Set(lines.map((item) => item.line.season))].sort((a, b) => b - a);
  const finalSeason = seasons.find((season) =>
    lines.some((item) => item.line.season === season && item.line.leagueChampionship),
  );
  const season = finalSeason ?? (seasons.includes(currentSeason) ? currentSeason : seasons[0]);
  const kind: Finishers["kind"] = finalSeason != null ? "final" : "leaders";

  const ranked = lines
    .filter((item) => item.line.season === season)
    .map((item) => {
      const place =
        kind === "leaders"
          ? (item.line.standing ?? placeNumber(item.line.place) ?? 99)
          : (placeNumber(item.line.place) ?? 99);
      return { ...item, place };
    })
    .filter((item) => item.place < 90)
    .sort((a, b) => a.place - b.place || a.line.espnTeamId - b.line.espnTeamId)
    .slice(0, 3);

  if (ranked.length === 0) return null;

  return {
    season,
    kind,
    places: ranked.map((item) => ({
      place: item.place,
      label: finishLabel(kind, item.place),
      teamName: item.line.teamName,
      ownerName: item.entry.ownerName,
      record: item.line.record,
      href: teamHref(item.line.leagueId, item.line.espnTeamId),
      espnTeamId: item.line.espnTeamId,
    })),
  };
}

function titleStat(count: number | null): string {
  if (count == null) return "—";
  return count === 1 ? "1 title" : `${count} titles`;
}

function leaderHref(entry: DirectoryEntry, season: number): string {
  const line = entry.seasons.find((item) => item.season === season) ?? entry.seasons[0];
  return line ? teamHref(line.leagueId, line.espnTeamId) : "/records";
}

export function careerLeaders(entries: DirectoryEntry[], season: number): Leaders {
  const byTitles = entries.some((entry) => (entry.leagueChampionships ?? 0) > 0);
  const rows = [...entries].sort((a, b) => {
    if (byTitles) {
      const titles = (b.leagueChampionships ?? -1) - (a.leagueChampionships ?? -1);
      if (titles !== 0) return titles;
    }
    return b.percentage - a.percentage || a.ownerName.localeCompare(b.ownerName);
  });

  return {
    heading: byTitles ? "Career titles" : "Career win rate",
    rows: rows.slice(0, 5).map((entry) => ({
      id: entry.id,
      ownerName: entry.ownerName,
      teamName: entry.teamName,
      href: leaderHref(entry, season),
      stat: byTitles ? titleStat(entry.leagueChampionships) : `${formatWinPercent(entry.percentage)}%`,
      detail: byTitles
        ? `${formatWinPercent(entry.percentage)}% career`
        : formatRecord(entry.wins, entry.losses, entry.ties),
    })),
  };
}

export function myTeamCard(input: {
  manager: { espnLeagueId: number; espnTeamId: number } | null;
  leagueEspnId: number;
  teams: BoardTeam[];
}): MyTeamCard {
  if (!input.manager) return { state: "guest" };
  if (input.manager.espnLeagueId !== input.leagueEspnId) return { state: "missing" };
  const team = input.teams.find((entry) => entry.espnTeamId === input.manager?.espnTeamId);
  if (!team) return { state: "missing" };
  return {
    state: "ready",
    name: team.name,
    ownerName: team.ownerName,
    abbrev: team.abbrev,
    espnTeamId: team.espnTeamId,
      href: "/me",
    wins: team.wins,
    losses: team.losses,
    ties: team.ties,
    winRate: formatWinPercent(team.percentage),
  };
}
