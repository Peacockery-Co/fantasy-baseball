import { prisma } from "./db";
import { readOwnerIds } from "./espn/owners";
import { readScoringItems } from "./league-store";

export async function loadManagerSeason(managerId: string) {
  const manager = await prisma.manager.findUnique({
    where: { id: managerId },
    select: { id: true, email: true, espnLeagueId: true, espnTeamId: true },
  });
  if (!manager) return null;

  const league = await prisma.league.findFirst({
    where: { espnLeagueId: manager.espnLeagueId, dataSource: "espn" },
    orderBy: { season: "desc" },
    include: {
      teams: {
        orderBy: { espnTeamId: "asc" },
        include: { rosterEntries: { orderBy: { sortOrder: "asc" } } },
      },
      matchups: { orderBy: [{ matchupPeriodId: "asc" }, { espnMatchupId: "asc" }] },
    },
  });

  const team = league?.teams.find((entry) => entry.espnTeamId === manager.espnTeamId) ?? null;
  return {
    manager,
    league,
    team,
    scoringItems: readScoringItems(league?.scoringItems),
  };
}

export function ownerIdsForTeam(ownerIds: unknown): string[] {
  return readOwnerIds(ownerIds);
}
