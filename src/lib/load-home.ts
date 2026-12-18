import { cache } from "react";
import { prisma } from "./db";
import { scoringTypeLabel } from "./espn/format";
import {
  careerLeaders,
  currentStandings,
  myTeamCard,
  standingsKind,
  topFinishers,
  usesFinalStandings,
  weekMatchups,
  weekTitle,
  type HomeBoard,
} from "./home-board";
import { loadDirectory } from "./load-directory";
import { formatSynced } from "./present";
import { readManagerId } from "./session";

export const loadHome = cache(async (): Promise<HomeBoard | null> => {
  const directory = await loadDirectory();
  if (!directory) return null;

  const league = await prisma.league.findUnique({
    where: { id: directory.currentId },
    select: {
      id: true,
      name: true,
      season: true,
      scoringType: true,
      isPublic: true,
      espnLeagueId: true,
      currentMatchupPeriod: true,
      syncedAt: true,
      teams: {
        orderBy: { espnTeamId: "asc" },
        select: {
          espnTeamId: true,
          name: true,
          abbrev: true,
          ownerName: true,
          wins: true,
          losses: true,
          ties: true,
          percentage: true,
          pointsFor: true,
          seasonPoints: true,
          rankCalculatedFinal: true,
        },
      },
    },
  });
  if (!league) return null;

  const matchups = await prisma.matchup.findMany({
    where: { leagueId: league.id, matchupPeriodId: league.currentMatchupPeriod },
    orderBy: { espnMatchupId: "asc" },
    select: {
      espnMatchupId: true,
      winner: true,
      playoffTierType: true,
      homeTeamEspnId: true,
      awayTeamEspnId: true,
      homeTotalPoints: true,
      awayTotalPoints: true,
      homeCategoryWins: true,
      awayCategoryWins: true,
    },
  });

  const managerId = await readManagerId();
  const manager = managerId
    ? await prisma.manager.findUnique({
        where: { id: managerId },
        select: { espnLeagueId: true, espnTeamId: true },
      })
    : null;

  const standings = currentStandings(league.teams, league.scoringType, league.id);

  return {
    name: league.name,
    leagueId: league.id,
    season: league.season,
    scoringLabel: scoringTypeLabel(league.scoringType),
    scoringType: league.scoringType,
    teamCount: league.teams.length,
    sample: directory.sample,
    visibility: league.isPublic ? "Public" : "Private",
    syncedLabel: formatSynced(league.syncedAt),
    weekLabel: weekTitle(league.currentMatchupPeriod, matchups),
    myTeam: myTeamCard({
      manager,
      leagueEspnId: league.espnLeagueId,
      teams: standings,
    }),
    matchups: weekMatchups(matchups, league.teams, league.scoringType, league.id),
    standings,
    standingsKind: standingsKind(league.scoringType),
    finalStandings: usesFinalStandings(league.teams),
    finishers: topFinishers(directory.entries, league.season),
    leaders: careerLeaders(directory.entries, league.season),
  };
});
