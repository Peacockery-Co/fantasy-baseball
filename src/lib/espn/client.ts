import { usesCategoryScores } from "./format";
import { espnErrorMessage, mergeMatchupScores } from "./parse";
import type { EspnLeagueCredentials } from "./types";
import { leagueBoxscoreUrl, leagueHistoryUrl, leaguePendingTransactionsUrl, leagueReadUrl } from "./urls";

export class EspnApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "EspnApiError";
    this.status = status;
  }
}

export interface EspnReadClient {
  fetchLeague(input: {
    leagueId: number;
    season: number;
    credentials: EspnLeagueCredentials | null;
  }): Promise<unknown>;
  fetchPendingTransactions(input: {
    leagueId: number;
    season: number;
    credentials: EspnLeagueCredentials;
  }): Promise<unknown>;
}

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function requestJson(
  fetchImpl: typeof fetch,
  url: string,
  credentials: EspnLeagueCredentials | null,
): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": USER_AGENT,
  };
  if (credentials) {
    headers.Cookie = `espn_s2=${credentials.espnS2}; SWID=${credentials.swid}`;
  }

  let response: Response;
  try {
    response = await fetchImpl(url, { headers, cache: "no-store" });
  } catch {
    throw new EspnApiError(0, "ESPN could not be reached.");
  }

  const text = await response.text();
  if (!response.ok) {
    let body: unknown = null;
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
    throw new EspnApiError(response.status, espnErrorMessage(response.status, body));
  }
  if (text.trimStart().startsWith("<")) {
    throw new EspnApiError(response.status, "ESPN returned HTML instead of league JSON.");
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new EspnApiError(response.status, "ESPN returned a response that was not JSON.");
  }
}

function scoringTypeOf(raw: unknown): string {
  if (!isRecord(raw) || !isRecord(raw.settings) || !isRecord(raw.settings.scoringSettings)) return "";
  return typeof raw.settings.scoringSettings.scoringType === "string"
    ? raw.settings.scoringSettings.scoringType
    : "";
}

function hasCategoryLines(raw: unknown): boolean {
  if (!isRecord(raw) || !Array.isArray(raw.schedule)) return false;
  return raw.schedule.some((matchup) => {
    if (!isRecord(matchup) || !isRecord(matchup.home)) return false;
    const cumulative = matchup.home.cumulativeScore;
    return isRecord(cumulative) && isRecord(cumulative.scoreByStat);
  });
}

function unwrapHistory(raw: unknown): unknown {
  if (!Array.isArray(raw)) return raw;
  const league = raw.find(isRecord);
  if (!league) {
    throw new EspnApiError(404, "ESPN could not find that baseball league for the season you entered.");
  }
  return league;
}

async function readLeague(
  fetchImpl: typeof fetch,
  leagueId: number,
  season: number,
  credentials: EspnLeagueCredentials | null,
): Promise<unknown> {
  try {
    return await requestJson(fetchImpl, leagueReadUrl(season, leagueId), credentials);
  } catch (error) {
    if (!(error instanceof EspnApiError) || error.status !== 404) throw error;
    const history = await requestJson(fetchImpl, leagueHistoryUrl(season, leagueId), credentials);
    return unwrapHistory(history);
  }
}

export function createEspnReadClient(fetchImpl: typeof fetch = fetch): EspnReadClient {
  return {
    async fetchLeague({ leagueId, season, credentials }) {
      const main = await readLeague(fetchImpl, leagueId, season, credentials);
      if (!usesCategoryScores(scoringTypeOf(main)) || hasCategoryLines(main)) return main;
      try {
        const boxscore = await requestJson(
          fetchImpl,
          leagueBoxscoreUrl(season, leagueId),
          credentials,
        );
        return mergeMatchupScores(main, [boxscore]);
      } catch {
        return main;
      }
    },
    async fetchPendingTransactions({ leagueId, season, credentials }) {
      return requestJson(
        fetchImpl,
        leaguePendingTransactionsUrl(season, leagueId),
        credentials,
      );
    },
  };
}
