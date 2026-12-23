import type { EspnLeagueCredentials } from "./espn/types";
import { espnLogoNeedsCredentials, sanitizeTeamLogoUrl } from "./team-logo";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export async function fetchTeamLogo(
  logoUrl: string,
  credentials: EspnLeagueCredentials | null,
): Promise<{ body: ArrayBuffer; contentType: string } | null> {
  const safeUrl = sanitizeTeamLogoUrl(logoUrl);
  if (!safeUrl) return null;

  const headers: Record<string, string> = {
    Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    "User-Agent": USER_AGENT,
  };
  if (credentials && espnLogoNeedsCredentials(safeUrl)) {
    headers.Cookie = `espn_s2=${credentials.espnS2}; SWID=${credentials.swid}`;
  }

  try {
    const needsCredentials = Boolean(credentials && espnLogoNeedsCredentials(safeUrl));
    const response = await fetch(safeUrl, {
      headers,
      cache: needsCredentials ? "no-store" : "force-cache",
      ...(needsCredentials ? {} : { next: { revalidate: 86400 } }),
      redirect: "follow",
    });
    if (!response.ok) return null;
    if (!sanitizeTeamLogoUrl(response.url)) return null;
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) return null;
    return { body: await response.arrayBuffer(), contentType };
  } catch {
    return null;
  }
}
