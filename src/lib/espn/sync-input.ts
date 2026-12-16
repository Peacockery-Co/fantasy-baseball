import type { EspnLeagueCredentials, SyncInput } from "./types";

const SWID_UUID =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export function parseSyncInput(input: {
  leagueId: string;
  season: string;
  espnS2: string;
  swid: string;
}): SyncInput {
  const leagueId = Number(input.leagueId.trim());
  const season = Number(input.season.trim());
  if (!Number.isInteger(leagueId) || leagueId <= 0) {
    return { ok: false, error: "Enter the ESPN league ID from the league URL." };
  }
  if (!Number.isInteger(season) || season < 2018 || season > 2035) {
    return { ok: false, error: "Enter a baseball season year, such as 2026." };
  }

  const espnS2 = input.espnS2.trim();
  const swidRaw = input.swid.trim();
  if (!espnS2 && !swidRaw) {
    return { ok: true, leagueId, season, credentials: null };
  }
  if (!espnS2 || !swidRaw) {
    return { ok: false, error: "Private leagues need both espn_s2 and SWID." };
  }
  const cookies = parseEspnCookiePair(espnS2, swidRaw);
  if (!cookies.ok) return cookies;
  return { ok: true, leagueId, season, credentials: cookies.credentials };
}

export function parseEspnCookiePair(
  espnS2Raw: string,
  swidRaw: string,
): { ok: true; credentials: EspnLeagueCredentials } | { ok: false; error: string } {
  const espnS2 = espnS2Raw.trim();
  const swid = swidRaw.trim();
  if (!espnS2 || !swid) {
    return { ok: false, error: "Enter both espn_s2 and SWID." };
  }
  if (espnS2.length < 20 || espnS2.length > 2000 || /\s/.test(espnS2)) {
    return { ok: false, error: "espn_s2 does not look like an ESPN cookie value." };
  }

  const bare = swid.replace(/^\{|\}$/g, "");
  if (!SWID_UUID.test(bare)) {
    return {
      ok: false,
      error: "SWID should look like {1234ABCD-...}, including the braces.",
    };
  }

  return { ok: true, credentials: { espnS2, swid: `{${bare}}` } };
}
