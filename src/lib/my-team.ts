import { prisma } from "./db";
import { readScoringItems } from "./league-store";

export async function loadTeamSeason(espnLeagueId: number, espnTeamId: number | null) {
  const league = await prisma.league.findFirst({
    where: { espnLeagueId, dataSource: "espn" },
    orderBy: { season: "desc" },
    include: {
      teams: {
        orderBy: { espnTeamId: "asc" },
        include: { rosterEntries: { orderBy: { sortOrder: "asc" } } },
      },
      matchups: { orderBy: [{ matchupPeriodId: "asc" }, { espnMatchupId: "asc" }] },
    },
  });

  const team = league?.teams.find((entry) => entry.espnTeamId === espnTeamId) ?? null;
  return {
    league,
    team,
    scoringItems: readScoringItems(league?.scoringItems),
  };
}
