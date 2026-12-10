export type SeasonRef = {
  espnLeagueId: number;
  season: number;
  dataSource: string;
};

/**
 * Career stats use every stored season of one ESPN league.
 * The standings link uses the newest of those seasons.
 * When a real league is present, sample leagues stay out of that set.
 * `leagues` must already be ordered with the most recently synced row first.
 */
export function directorySeasons<T extends SeasonRef>(
  leagues: T[],
): { current: T; seasons: T[] } | null {
  if (leagues.length === 0) return null;
  const anchor = leagues.find((league) => league.dataSource !== "sample") ?? leagues[0];
  const seasons = leagues.filter((league) => league.espnLeagueId === anchor.espnLeagueId);
  const current = seasons.reduce((best, league) => (league.season > best.season ? league : best));
  return { current, seasons };
}
