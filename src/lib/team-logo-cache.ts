interface CachedTeamLogo {
  body: Buffer;
  contentType: string;
}

interface CacheEntry extends CachedTeamLogo {
  expiresAt: number;
}

const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 200;
const cache = new Map<string, CacheEntry>();

function cacheKey(leagueId: string, espnTeamId: number, sourceUrl: string): string {
  return `${leagueId}:${espnTeamId}:${sourceUrl}`;
}

export function readCachedTeamLogo(
  leagueId: string,
  espnTeamId: number,
  sourceUrl: string,
): CachedTeamLogo | null {
  const key = cacheKey(leagueId, espnTeamId, sourceUrl);
  const hit = cache.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return { body: hit.body, contentType: hit.contentType };
}

export function writeCachedTeamLogo(
  leagueId: string,
  espnTeamId: number,
  sourceUrl: string,
  logo: CachedTeamLogo,
): void {
  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(cacheKey(leagueId, espnTeamId, sourceUrl), {
    body: logo.body,
    contentType: logo.contentType,
    expiresAt: Date.now() + TTL_MS,
  });
}
