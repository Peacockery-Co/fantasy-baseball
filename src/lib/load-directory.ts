import { prisma } from "./db";
import { directorySeasons } from "./primary-league";
import { buildTeamDirectory, type DirectoryEntry } from "./team-directory";

export type DirectoryView = {
  name: string;
  currentId: string;
  sample: boolean;
  entries: DirectoryEntry[];
};

export async function loadDirectory(): Promise<DirectoryView | null> {
  const leagues = await prisma.league.findMany({
    orderBy: [{ syncedAt: "desc" }, { season: "desc" }],
    select: {
      id: true,
      name: true,
      season: true,
      scoringType: true,
      espnLeagueId: true,
      dataSource: true,
      teams: {
        orderBy: { espnTeamId: "asc" },
        select: {
          espnTeamId: true,
          name: true,
          ownerName: true,
          wins: true,
          losses: true,
          ties: true,
          percentage: true,
          pointsFor: true,
          seasonPoints: true,
          rankCalculatedFinal: true,
          playoffSeed: true,
        },
      },
    },
  });

  const chosen = directorySeasons(leagues);
  if (!chosen || chosen.seasons.length === 0) return null;

  return {
    name: chosen.current.name,
    currentId: chosen.current.id,
    sample: chosen.seasons.every((league) => league.dataSource === "sample"),
    entries: buildTeamDirectory(
      chosen.seasons.map((league) => ({
        leagueId: league.id,
        season: league.season,
        scoringType: league.scoringType,
        teams: league.teams,
      })),
    ),
  };
}
