"use server";

import { redirect } from "next/navigation";
import { isDraftPosition, type DraftPosition } from "@/lib/draft-board-view";
import { parsePlayerCsv, playersFromMlb } from "@/lib/draft-setup";
import {
  clearKeeper,
  createSetupDraft,
  editDraftPlayer,
  goLiveDraft,
  importDraftPlayers,
  placeKeeper,
  previousDraftOrder,
  recordPickTrade,
  setDraftOrder,
  setDraftScribe,
} from "@/lib/draft-setup-store";
import { readCommissionerSignedIn } from "@/lib/session";

export type SetupState = { error: string | null; notice: string | null };

function seasonOf(formData: FormData): number {
  const season = Number(formData.get("season"));
  if (!Number.isInteger(season) || season < 2000 || season > 2100) {
    throw new Error("Choose a draft season.");
  }
  return season;
}

async function gate(): Promise<void> {
  if (!(await readCommissionerSignedIn())) redirect("/commissioner");
}

function redirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")
  );
}

function fail(error: unknown): SetupState {
  return { error: error instanceof Error ? error.message : "That change could not be saved.", notice: null };
}

export async function createDraftAction(_previous: SetupState, formData: FormData): Promise<SetupState> {
  await gate();
  try {
    const season = seasonOf(formData);
    const order = await previousDraftOrder(season);
    if (order.length < 2) return { error: "There is no earlier draft order to copy.", notice: null };
    await createSetupDraft({ season, order, rounds: 26 });
    redirect(`/drafts/${season}/setup`);
  } catch (error) {
    if (redirectError(error)) throw error;
    return fail(error);
  }
}

export async function saveOrderAction(_previous: SetupState, formData: FormData): Promise<SetupState> {
  await gate();
  try {
    const season = seasonOf(formData);
    const order = formData.getAll("manager").map(String).filter(Boolean);
    const result = await setDraftOrder(season, order);
    if (!result.ok) return { error: result.error, notice: null };
    redirect(`/drafts/${season}/setup`);
  } catch (error) {
    if (redirectError(error)) throw error;
    return fail(error);
  }
}

export async function placeKeeperAction(_previous: SetupState, formData: FormData): Promise<SetupState> {
  await gate();
  try {
    const season = seasonOf(formData);
    const result = await placeKeeper({
      season,
      manager: String(formData.get("manager") ?? ""),
      round: Number(formData.get("round")),
      player: String(formData.get("player") ?? ""),
    });
    if (!result.ok) return { error: result.error, notice: null };
    redirect(`/drafts/${season}/setup`);
  } catch (error) {
    if (redirectError(error)) throw error;
    return fail(error);
  }
}

export async function clearKeeperAction(formData: FormData): Promise<void> {
  await gate();
  const season = seasonOf(formData);
  await clearKeeper(season, Number(formData.get("overall")));
  redirect(`/drafts/${season}/setup`);
}

export async function tradeAction(_previous: SetupState, formData: FormData): Promise<SetupState> {
  await gate();
  try {
    const season = seasonOf(formData);
    const overalls = formData.getAll("overall").map((value) => Number(value));
    const targets = formData.getAll("to").map(String);
    const moves = overalls.flatMap((overall, index) => {
      const to = targets[index]?.trim() ?? "";
      if (!Number.isInteger(overall) || overall < 1 || !to) return [];
      return [{ overall, to }];
    });
    const result = await recordPickTrade({ season, name: String(formData.get("name") ?? ""), moves });
    if (!result.ok) return { error: result.error, notice: null };
    redirect(`/drafts/${season}/setup`);
  } catch (error) {
    if (redirectError(error)) throw error;
    return fail(error);
  }
}

export async function importMlbAction(_previous: SetupState, formData: FormData): Promise<SetupState> {
  await gate();
  try {
    const season = seasonOf(formData);
    const year = Number(formData.get("playerSeason") ?? season);
    const [peopleResponse, teamResponse] = await Promise.all([
      fetch(`https://statsapi.mlb.com/api/v1/sports/1/players?season=${year}`, { cache: "no-store" }),
      fetch("https://statsapi.mlb.com/api/v1/teams?sportId=1", { cache: "no-store" }),
    ]);
    if (!peopleResponse.ok || !teamResponse.ok) {
      return { error: "MLB did not return the player list. Try the CSV import.", notice: null };
    }
    const peopleBody = (await peopleResponse.json()) as { people?: Parameters<typeof playersFromMlb>[0] };
    const teamBody = (await teamResponse.json()) as { teams?: { id: number; abbreviation: string }[] };
    const players = playersFromMlb(peopleBody.people ?? [], teamBody.teams ?? []);
    const count = await importDraftPlayers(season, players);
    redirect(`/drafts/${season}/setup?notice=${encodeURIComponent(`Imported ${count} players.`)}`);
  } catch (error) {
    if (redirectError(error)) throw error;
    return fail(error);
  }
}

export async function importCsvAction(_previous: SetupState, formData: FormData): Promise<SetupState> {
  await gate();
  try {
    const season = seasonOf(formData);
    const parsed = parsePlayerCsv(String(formData.get("csv") ?? ""));
    if (parsed.players.length === 0) {
      return { error: parsed.errors[0] ?? "Add at least one player.", notice: null };
    }
    await importDraftPlayers(season, parsed.players);
    const notice = parsed.errors.length
      ? `Imported ${parsed.players.length} players. ${parsed.errors.length} rows were skipped.`
      : `Imported ${parsed.players.length} players.`;
    redirect(`/drafts/${season}/setup?notice=${encodeURIComponent(notice)}`);
  } catch (error) {
    if (redirectError(error)) throw error;
    return fail(error);
  }
}

export async function editPlayerAction(formData: FormData): Promise<void> {
  await gate();
  const season = seasonOf(formData);
  const position = String(formData.get("position") ?? "");
  if (!isDraftPosition(position)) redirect(`/drafts/${season}/setup`);
  await editDraftPlayer({
    id: String(formData.get("playerId") ?? ""),
    season,
    position: position as DraftPosition,
    mlbTeam: String(formData.get("mlbTeam") ?? ""),
  });
  const query = String(formData.get("q") ?? "").trim();
  redirect(query ? `/drafts/${season}/setup?q=${encodeURIComponent(query)}` : `/drafts/${season}/setup`);
}

export async function scribeAction(_previous: SetupState, formData: FormData): Promise<SetupState> {
  await gate();
  try {
    const season = seasonOf(formData);
    const result = await setDraftScribe(season, String(formData.get("managerId") ?? ""), formData.get("granted") === "true");
    if (!result.ok) return { error: result.error, notice: null };
    redirect(`/drafts/${season}/setup`);
  } catch (error) {
    if (redirectError(error)) throw error;
    return fail(error);
  }
}

export async function goLiveAction(_previous: SetupState, formData: FormData): Promise<SetupState> {
  await gate();
  try {
    const season = seasonOf(formData);
    const result = await goLiveDraft(season);
    if (!result.ok) return { error: result.error, notice: null };
    redirect(`/drafts/${season}/setup`);
  } catch (error) {
    if (redirectError(error)) throw error;
    return fail(error);
  }
}
