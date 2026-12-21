"use server";

import { redirect } from "next/navigation";
import { createEspnReadClient, EspnApiError } from "@/lib/espn/client";
import { EspnParseError } from "@/lib/espn/parse";
import { parseSyncInput } from "@/lib/espn/sync-input";
import type { EspnLeagueCredentials } from "@/lib/espn/types";
import { prisma } from "@/lib/db";
import { persistParsedLeague, readStoredCredentials } from "@/lib/league-store";
import { readCommissionerSignedIn } from "@/lib/session";
import { syncLeagueHistory, type SyncHistoryResult } from "@/lib/sync-league-history";

export type ActionState = { error: string | null };

function safeError(error: unknown): string {
  if (error instanceof EspnApiError || error instanceof EspnParseError) return error.message;
  if (error instanceof Error && !/espn_s2|swid|cookie=/i.test(error.message)) {
    if (/CREDENTIALS_ENCRYPTION_KEY|ESPN|credential|private league|season|league/i.test(error.message)) {
      return error.message;
    }
  }
  return "The league could not be synced.";
}

async function storedSeasons(espnLeagueId: number): Promise<number[]> {
  const rows = await prisma.league.findMany({
    where: { espnLeagueId, dataSource: "espn" },
    select: { season: true },
  });
  return rows.map((row) => row.season);
}

async function credentialsForLeague(
  espnLeagueId: number,
  preferredId?: string,
): Promise<EspnLeagueCredentials | null> {
  if (preferredId) {
    const own = await readStoredCredentials(preferredId);
    if (own) return own;
  }
  const rows = await prisma.league.findMany({
    where: { espnLeagueId, dataSource: "espn" },
    select: { id: true },
    orderBy: { season: "desc" },
  });
  for (const row of rows) {
    if (row.id === preferredId) continue;
    const credentials = await readStoredCredentials(row.id);
    if (credentials) return credentials;
  }
  return null;
}

function redirectToNewest(result: SyncHistoryResult, destination: "scoreboard" | "commissioner"): never {
  const newest = result.saved[0];
  if (!newest) {
    throw new Error("No seasons were saved.");
  }
  const missed = result.missed.map((row) => row.season).join(",");
  if (destination === "commissioner") {
    redirect(missed ? `/commissioner?missed=${missed}` : "/commissioner");
  }
  redirect(
    missed
      ? `/leagues/${newest.id}/scoreboard?missed=${missed}`
      : `/leagues/${newest.id}/scoreboard`,
  );
}

export async function syncLeagueAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsedInput = parseSyncInput({
    leagueId: String(formData.get("leagueId") ?? ""),
    season: String(formData.get("season") ?? ""),
    espnS2: String(formData.get("espnS2") ?? ""),
    swid: String(formData.get("swid") ?? ""),
  });
  if (!parsedInput.ok) return { error: parsedInput.error };

  let result: SyncHistoryResult;
  try {
    const stored = await storedSeasons(parsedInput.leagueId);
    const client = createEspnReadClient();
    result = await syncLeagueHistory({
      anchorSeason: parsedInput.season,
      storedSeasons: stored,
      fetchLeague: (season) =>
        client.fetchLeague({
          leagueId: parsedInput.leagueId,
          season,
          credentials: parsedInput.credentials,
        }),
      persist: (parsed) =>
        persistParsedLeague(parsed, {
          credentials: parsedInput.credentials,
          dataSource: "espn",
        }),
    });
  } catch (error) {
    return { error: safeError(error) };
  }

  redirectToNewest(result, "scoreboard");
}

export async function resyncLeagueAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  // It uses the stored ESPN cookies, so only the commissioner may run it.
  if (!(await readCommissionerSignedIn())) redirect("/commissioner");
  const id = String(formData.get("leagueId") ?? "");
  const league = await prisma.league.findUnique({
    where: { id },
    select: { id: true, espnLeagueId: true, season: true, dataSource: true },
  });
  if (!league) return { error: "League not found." };
  if (league.dataSource === "sample") {
    return { error: "Sample data is stored locally and is not fetched from ESPN." };
  }

  let result: SyncHistoryResult;
  try {
    const credentials = await credentialsForLeague(league.espnLeagueId, league.id);
    const stored = await storedSeasons(league.espnLeagueId);
    const client = createEspnReadClient();
    result = await syncLeagueHistory({
      anchorSeason: Math.max(league.season, ...stored),
      storedSeasons: stored,
      fetchLeague: (season) =>
        client.fetchLeague({
          leagueId: league.espnLeagueId,
          season,
          credentials,
        }),
      persist: (parsed) =>
        persistParsedLeague(parsed, {
          credentials,
          dataSource: "espn",
        }),
    });
  } catch (error) {
    return { error: safeError(error) };
  }

  redirectToNewest(result, "commissioner");
}
