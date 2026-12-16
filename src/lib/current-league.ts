import { prisma } from "./db";
import { directorySeasons } from "./primary-league";

export async function loadCurrentEspnLeague() {
  const leagues = await prisma.league.findMany({
    orderBy: { syncedAt: "desc" },
    select: { id: true, espnLeagueId: true, season: true, dataSource: true, name: true },
  });
  const picked = directorySeasons(leagues);
  if (!picked || picked.current.dataSource === "sample") return null;

  return prisma.league.findUnique({
    where: { id: picked.current.id },
    select: {
      id: true,
      espnLeagueId: true,
      season: true,
      name: true,
      dataSource: true,
      teams: {
        orderBy: { name: "asc" },
        select: { espnTeamId: true, name: true, ownerName: true, ownerIds: true },
      },
    },
  });
}
