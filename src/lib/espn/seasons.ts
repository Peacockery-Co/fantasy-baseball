const EARLIEST_SEASON = 2001;
const LATEST_SEASON = 2100;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function addSeason(years: Set<number>, value: unknown) {
  if (typeof value !== "number" || !Number.isInteger(value)) return;
  if (value < EARLIEST_SEASON || value > LATEST_SEASON) return;
  years.add(value);
}

/**
 * Years to keep for one league: the fetched season, ESPN's `status.previousSeasons`,
 * and any season already stored. Stored years stay in the list even when ESPN omits them.
 */
export function seasonsToStore(raw: unknown, storedSeasons: number[] = []): number[] {
  const years = new Set<number>();
  if (isRecord(raw)) {
    addSeason(years, raw.seasonId);
    const status = isRecord(raw.status) ? raw.status : {};
    if (Array.isArray(status.previousSeasons)) {
      for (const year of status.previousSeasons) addSeason(years, year);
    }
  }
  for (const year of storedSeasons) addSeason(years, year);
  return [...years].sort((a, b) => b - a);
}
