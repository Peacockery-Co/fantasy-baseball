"use server";

import { redirect } from "next/navigation";
import { createEspnReadClient, EspnApiError } from "@/lib/espn/client";
import { EspnParseError, parseLeagueResponse } from "@/lib/espn/parse";
import { parseSyncInput } from "@/lib/espn/sync-input";
import { prisma } from "@/lib/db";
import { persistParsedLeague, readStoredCredentials } from "@/lib/league-store";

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

  let leagueId = "";
  try {
    const raw = await createEspnReadClient().fetchLeague({
      leagueId: parsedInput.leagueId,
      season: parsedInput.season,
      credentials: parsedInput.credentials,
    });
    const parsed = parseLeagueResponse(raw);
    const saved = await persistParsedLeague(parsed, {
      credentials: parsedInput.credentials,
      dataSource: "espn",
    });
    leagueId = saved.id;
  } catch (error) {
    return { error: safeError(error) };
  }

  redirect(`/leagues/${leagueId}`);
}

export async function resyncLeagueAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("leagueId") ?? "");
  const league = await prisma.league.findUnique({
    where: { id },
    select: { id: true, espnLeagueId: true, season: true, dataSource: true },
  });
  if (!league) return { error: "League not found." };
  if (league.dataSource === "sample") {
    return { error: "Sample data is stored locally and is not fetched from ESPN." };
  }

  try {
    const credentials = await readStoredCredentials(league.id);
    const raw = await createEspnReadClient().fetchLeague({
      leagueId: league.espnLeagueId,
      season: league.season,
      credentials,
    });
    const parsed = parseLeagueResponse(raw);
    await persistParsedLeague(parsed, { credentials: null, dataSource: "espn" });
  } catch (error) {
    return { error: safeError(error) };
  }

  redirect(`/leagues/${league.id}`);
}
