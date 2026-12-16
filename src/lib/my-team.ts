import { prisma } from "./db";
import { createEspnReadClient, EspnApiError } from "./espn/client";
import { readOwnerIds } from "./espn/owners";
import { parsePendingTransactions, tradesForTeam, type PendingTrade } from "./espn/pending";
import { readScoringItems } from "./league-store";
import { managerHasCredentials, readManagerCredentials } from "./manager-store";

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
    hasCredentials: await managerHasCredentials(manager.id),
  };
}

export type TradeRead =
  | { state: "absent" }
  | { state: "ready"; trades: PendingTrade[] }
  | { state: "error"; message: string };

export async function loadPendingTrades(input: {
  managerId: string;
  espnLeagueId: number;
  season: number;
  espnTeamId: number;
  hasCredentials: boolean;
}): Promise<TradeRead> {
  if (!input.hasCredentials) return { state: "absent" };
  try {
    const credentials = await readManagerCredentials(input.managerId);
    if (!credentials) return { state: "absent" };
    const raw = await createEspnReadClient().fetchPendingTransactions({
      leagueId: input.espnLeagueId,
      season: input.season,
      credentials,
    });
    return {
      state: "ready",
      trades: tradesForTeam(parsePendingTransactions(raw), input.espnTeamId),
    };
  } catch (error) {
    if (error instanceof EspnApiError && (error.status === 401 || error.status === 403)) {
      return {
        state: "error",
        message: "ESPN did not accept those cookies. Paste a fresh espn_s2 and SWID.",
      };
    }
    if (error instanceof EspnApiError) return { state: "error", message: error.message };
    if (error instanceof Error && /CREDENTIALS_ENCRYPTION_KEY/.test(error.message)) {
      return { state: "error", message: error.message };
    }
    return { state: "error", message: "Pending trades could not be read from ESPN." };
  }
}

export function ownerIdsForTeam(ownerIds: unknown): string[] {
  return readOwnerIds(ownerIds);
}
