import { EspnParseError, parseLeagueResponse } from "./espn/parse";
import { seasonsToStore } from "./espn/seasons";
import type { ParsedLeague } from "./espn/types";

export type SavedSeason = { season: number; id: string };

export type MissedSeason = { season: number; message: string };

export type SyncHistoryResult = {
  saved: SavedSeason[];
  missed: MissedSeason[];
};

function failureMessage(error: unknown): string {
  if (error instanceof EspnParseError || error instanceof Error) {
    if (!/espn_s2|swid|cookie=/i.test(error.message)) return error.message;
  }
  return "That season could not be saved.";
}

/**
 * Reads the anchor season, then every earlier season ESPN lists plus any season
 * already stored. A failure on an older season does not remove seasons already saved.
 */
export async function syncLeagueHistory(input: {
  anchorSeason: number;
  storedSeasons?: number[];
  fetchLeague: (season: number) => Promise<unknown>;
  persist: (parsed: ParsedLeague) => Promise<{ id: string }>;
}): Promise<SyncHistoryResult> {
  const anchorRaw = await input.fetchLeague(input.anchorSeason);
  const anchor = parseLeagueResponse(anchorRaw);
  const seasons = seasonsToStore(anchorRaw, input.storedSeasons);
  const saved: SavedSeason[] = [
    { season: anchor.season, id: (await input.persist(anchor)).id },
  ];
  const missed: MissedSeason[] = [];

  for (const season of seasons) {
    if (season === anchor.season) continue;
    try {
      const raw = await input.fetchLeague(season);
      const parsed = parseLeagueResponse(raw);
      if (parsed.espnLeagueId !== anchor.espnLeagueId || parsed.season !== season) {
        throw new EspnParseError(`ESPN returned a different league for ${season}.`);
      }
      saved.push({ season: parsed.season, id: (await input.persist(parsed)).id });
    } catch (error) {
      missed.push({ season, message: failureMessage(error) });
    }
  }

  saved.sort((a, b) => b.season - a.season);
  missed.sort((a, b) => b.season - a.season);
  return { saved, missed };
}
