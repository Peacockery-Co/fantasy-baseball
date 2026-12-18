import { prisma } from "./db";
import type { ScoringItem } from "./espn/types";
import { directorySeasons } from "./primary-league";
import { numericMap } from "./present";
import { buildTeamDirectory, type DirectoryEntry } from "./team-directory";

export type DirectoryView = {
  name: string;
  currentId: string;
  season: number;
  sample: boolean;
  scoringItems: ScoringItem[];
  entries: DirectoryEntry[];
};

function scoringItems(value: unknown): ScoringItem[] {
  if (!Array.isArray(value)) return [];
  const items: ScoringItem[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    if (typeof record.statId !== "number" || !Number.isFinite(record.statId)) continue;
    items.push({
      statId: record.statId,
      points: typeof record.points === "number" ? record.points : 0,
      isReverseItem: record.isReverseItem === true,
    });
  }
  return items;
}

export async function loadDirectory(): Promise<DirectoryView | null> {
  const leagues = await prisma.league.findMany({
    orderBy: [{ syncedAt: "desc" }, { season: "desc" }],
    select: {
      id: true,
      name: true,
      season: true,
      scoringType: true,
      scoringItems: true,
      espnLeagueId: true,
      dataSource: true,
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
          pointsAgainst: true,
          gamesBack: true,
          streak: true,
          seasonPoints: true,
          rankCalculatedFinal: true,
          playoffSeed: true,
          valuesByStat: true,
        },
      },
    },
  });

  const chosen = directorySeasons(leagues);
  if (!chosen || chosen.seasons.length === 0) return null;

  return {
    name: chosen.current.name,
    currentId: chosen.current.id,
    season: chosen.current.season,
    sample: chosen.seasons.every((league) => league.dataSource === "sample"),
    scoringItems: scoringItems(chosen.current.scoringItems),
    entries: buildTeamDirectory(
      chosen.seasons.map((league) => ({
        leagueId: league.id,
        season: league.season,
        scoringType: league.scoringType,
        teams: league.teams.map((team) => ({
          ...team,
          valuesByStat: numericMap(team.valuesByStat),
        })),
      })),
    ),
  };
}
