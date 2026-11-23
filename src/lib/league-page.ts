import { notFound } from "next/navigation";
import { prisma } from "./db";
import { leagueHasStoredCredentials, readScoringItems } from "./league-store";

export async function loadLeague(id: string) {
  const league = await prisma.league.findUnique({
    where: { id },
    select: {
      id: true,
      espnLeagueId: true,
      season: true,
      name: true,
      scoringType: true,
      isPublic: true,
      size: true,
      dataSource: true,
      currentMatchupPeriod: true,
      latestScoringPeriod: true,
      scoringPeriodId: true,
      matchupPeriodCount: true,
      scoringItems: true,
      divisions: true,
      syncedAt: true,
      teams: {
        orderBy: { espnTeamId: "asc" },
        include: { rosterEntries: { orderBy: { sortOrder: "asc" } } },
      },
      matchups: { orderBy: [{ matchupPeriodId: "asc" }, { espnMatchupId: "asc" }] },
    },
  });
  if (!league) notFound();
  const hasCredentials = await leagueHasStoredCredentials(league.id);
  return {
    league,
    scoringItems: readScoringItems(league.scoringItems),
    divisions: readDivisions(league.divisions),
    hasCredentials,
  };
}

function readDivisions(value: unknown): { id: number; name: string }[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    if (typeof record.id !== "number" || typeof record.name !== "string") return [];
    return [{ id: record.id, name: record.name }];
  });
}
