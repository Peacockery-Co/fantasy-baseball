import { rankTeams } from "./espn/format";
import { formatRecord } from "./present";

export type DirectoryTeam = {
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
  playoffSeed?: number | null;
  pointsAgainst?: number;
  gamesBack?: number;
  streak?: string;
  valuesByStat?: Record<string, number>;
};

export type DirectorySeason = {
  leagueId: string;
  season: number;
  scoringType: string;
  teams: DirectoryTeam[];
};

export type DirectorySeasonLine = {
  season: number;
  teamName: string;
  abbrev: string;
  record: string;
  place: string;
  leagueId: string;
  espnTeamId: number;
  playoffAppearance: boolean;
  regularSeasonTitle: boolean;
  leagueChampionship: boolean;
  /** Regular-season standings rank, matching the league table. */
  standing?: number;
  wins?: number;
  losses?: number;
  ties?: number;
  percentage?: number;
  pointsFor?: number;
  pointsAgainst?: number;
  gamesBack?: number;
  streak?: string;
  valuesByStat?: Record<string, number>;
};

export type DirectoryEntry = {
  id: string;
  ownerName: string;
  teamName: string;
  wins: number;
  losses: number;
  ties: number;
  percentage: number;
  points: number;
  rank: number;
  playoffAppearances: number | null;
  regularSeasonTitles: number | null;
  leagueChampionships: number | null;
  seasons: DirectorySeasonLine[];
};

export function formatWinPercent(percentage: number): string {
  if (!Number.isFinite(percentage)) return "—";
  const value = Math.abs(percentage) <= 1 ? percentage * 100 : percentage;
  return value.toFixed(2);
}

export function ordinal(place: number): string {
  const mod100 = place % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${place}th`;
  switch (place % 10) {
    case 1:
      return `${place}st`;
    case 2:
      return `${place}nd`;
    case 3:
      return `${place}rd`;
    default:
      return `${place}th`;
  }
}

/**
 * ESPN's final rank is the finish after the playoff bracket.
 * A blank or zero rank means that season has no finish, as in 2020.
 */
function finalPlace(rank: number | null): number | null {
  if (rank == null || rank < 1) return null;
  return rank;
}

function addKnown(current: number | null, known: boolean, hit: boolean): number | null {
  if (!known) return current;
  return (current ?? 0) + (hit ? 1 : 0);
}

/**
 * One row per franchise (ESPN team id) across the seasons of a single league.
 * The name and owner come from the newest season. Win record sums every season.
 * A top-four finish is a playoff appearance. Final first place is the championship.
 * The No. 1 playoff seed won the regular season.
 */

export function buildTeamDirectory(seasons: DirectorySeason[]): DirectoryEntry[] {
  type Accumulator = {
    espnTeamId: number;
    ownerName: string;
    teamName: string;
    latestSeason: number;
    wins: number;
    losses: number;
    ties: number;
    storedPercentage: number;
    points: number;
    rank: number;
    playoffAppearances: number | null;
    regularSeasonTitles: number | null;
    leagueChampionships: number | null;
    seasonCount: number;
    seasons: DirectorySeasonLine[];
  };

  const byTeam = new Map<number, Accumulator>();

  for (const season of [...seasons].sort((a, b) => b.season - a.season)) {
    const ranked = rankTeams(season.teams, season.scoringType);
    ranked.forEach((team, index) => {
      const computedPlace = index + 1;
      const finish = finalPlace(team.rankCalculatedFinal);
      const known = finish != null;
      const playoffAppearance = known && finish <= 4;
      const regularSeasonTitle = known && team.playoffSeed === 1;
      const leagueChampionship = finish === 1;
      const line: DirectorySeasonLine = {
        season: season.season,
        teamName: team.name,
        abbrev: team.abbrev.trim() || team.name.slice(0, 4).toUpperCase(),
        record: formatRecord(team.wins, team.losses, team.ties),
        place: finish != null ? ordinal(finish) : team.rankCalculatedFinal === 0 ? "—" : ordinal(computedPlace),
        leagueId: season.leagueId,
        espnTeamId: team.espnTeamId,
        playoffAppearance,
        regularSeasonTitle,
        leagueChampionship,
        standing: computedPlace,
        wins: team.wins,
        losses: team.losses,
        ties: team.ties,
        percentage: team.percentage,
        pointsFor: team.pointsFor,
        pointsAgainst: team.pointsAgainst,
        gamesBack: team.gamesBack,
        streak: team.streak,
        valuesByStat: team.valuesByStat,
      };
      const existing = byTeam.get(team.espnTeamId);
      if (!existing) {
        byTeam.set(team.espnTeamId, {
          espnTeamId: team.espnTeamId,
          ownerName: team.ownerName.trim() || team.name,
          teamName: team.name,
          latestSeason: season.season,
          wins: team.wins,
          losses: team.losses,
          ties: team.ties,
          storedPercentage: team.percentage,
          points: team.pointsFor,
          rank: computedPlace,
          playoffAppearances: known ? (playoffAppearance ? 1 : 0) : null,
          regularSeasonTitles: known ? (regularSeasonTitle ? 1 : 0) : null,
          leagueChampionships: known ? (leagueChampionship ? 1 : 0) : null,
          seasonCount: 1,
          seasons: [line],
        });
        return;
      }
      existing.wins += team.wins;
      existing.losses += team.losses;
      existing.ties += team.ties;
      existing.points += team.pointsFor;
      existing.playoffAppearances = addKnown(existing.playoffAppearances, known, playoffAppearance);
      existing.regularSeasonTitles = addKnown(existing.regularSeasonTitles, known, regularSeasonTitle);
      existing.leagueChampionships = addKnown(existing.leagueChampionships, known, leagueChampionship);
      existing.seasonCount += 1;
      existing.seasons.push(line);
      if (season.season > existing.latestSeason) {
        existing.latestSeason = season.season;
        existing.ownerName = team.ownerName.trim() || team.name;
        existing.teamName = team.name;
        existing.storedPercentage = team.percentage;
        existing.rank = computedPlace;
      }
    });
  }

  const entries: DirectoryEntry[] = [...byTeam.values()].map((team) => {
    const games = team.wins + team.losses + team.ties;
    const percentage =
      team.seasonCount === 1 ? team.storedPercentage : games === 0 ? 0 : team.wins / games;
    return {
      id: String(team.espnTeamId),
      ownerName: team.ownerName,
      teamName: team.teamName,
      wins: team.wins,
      losses: team.losses,
      ties: team.ties,
      percentage,
      points: team.points,
      rank: team.rank,
      playoffAppearances: team.playoffAppearances,
      regularSeasonTitles: team.regularSeasonTitles,
      leagueChampionships: team.leagueChampionships,
      seasons: team.seasons.sort((a, b) => b.season - a.season),
    };
  });

  entries.sort(
    (a, b) =>
      b.percentage - a.percentage ||
      b.wins - a.wins ||
      b.points - a.points ||
      a.ownerName.localeCompare(b.ownerName),
  );
  return entries;
}
