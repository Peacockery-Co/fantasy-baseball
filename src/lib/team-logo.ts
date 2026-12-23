const ESPN_LOGO_HOSTS = [
  "espn.com",
  "espncdn.com",
  "fantasy.espn.com",
];

const BLOCKED_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);

function hostnameOf(url: URL): string {
  return url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
}

function isPrivateHostname(hostname: string): boolean {
  if (BLOCKED_HOSTS.has(hostname) || hostname.endsWith(".localhost") || hostname.endsWith(".local")) {
    return true;
  }
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) {
    const parts = hostname.split(".").map(Number);
    const [a, b] = parts;
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }
  return hostname.includes(":");
}

/** Keep http(s) team logos and drop anything that cannot be fetched safely. */
export function sanitizeTeamLogoUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (isPrivateHostname(hostnameOf(url))) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function espnLogoNeedsCredentials(logoUrl: string): boolean {
  try {
    const hostname = hostnameOf(new URL(logoUrl));
    return ESPN_LOGO_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

export function defaultEspnTeamLogoUrl(teamId: number): string {
  const index = Number.isInteger(teamId) && teamId > 0 ? ((teamId - 1) % 20) + 1 : 1;
  return `https://g.espncdn.com/lm-static/flb/images/default_logos/${index}.svg`;
}

function logoVersion(logoUrl: string | null | undefined, teamId: number): string {
  const source = logoUrl?.trim() || defaultEspnTeamLogoUrl(teamId);
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function teamLogoSrc(
  leagueId: string,
  espnTeamId: number,
  logoUrl?: string | null,
): string {
  const version = logoVersion(logoUrl, espnTeamId);
  return `/api/leagues/${encodeURIComponent(leagueId)}/teams/${espnTeamId}/logo?v=${version}`;
}

export function teamLogoCacheControl(version: string | null): string {
  if (version) return "public, max-age=31536000, immutable";
  return "public, max-age=3600, stale-while-revalidate=86400";
}
