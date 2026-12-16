const READ_ORIGIN = "https://lm-api-reads.fantasy.espn.com";
const WRITE_ORIGIN = "https://lm-api-writes.fantasy.espn.com";

const LEAGUE_VIEWS = ["mSettings", "mTeam", "mRoster", "mStandings", "mMatchupScore", "mBoxscore"] as const;

function leaguePath(season: number, leagueId: number): string {
  return `/apis/v3/games/flb/seasons/${season}/segments/0/leagues/${leagueId}`;
}

export function leagueReadUrl(season: number, leagueId: number): string {
  const url = new URL(leaguePath(season, leagueId), READ_ORIGIN);
  for (const view of LEAGUE_VIEWS) url.searchParams.append("view", view);
  return url.toString();
}

export function leagueBoxscoreUrl(season: number, leagueId: number): string {
  const url = new URL(leaguePath(season, leagueId), READ_ORIGIN);
  url.searchParams.set("view", "mBoxscore");
  return url.toString();
}

/** Seasons ESPN no longer serves on the current league path, typically before 2018. */
export function leagueHistoryUrl(season: number, leagueId: number): string {
  const url = new URL(`/apis/v3/games/flb/leagueHistory/${leagueId}`, READ_ORIGIN);
  url.searchParams.set("seasonId", String(season));
  for (const view of LEAGUE_VIEWS) url.searchParams.append("view", view);
  return url.toString();
}

export function leagueMatchupReadUrl(
  season: number,
  leagueId: number,
  matchupPeriodId: number,
): string {
  const url = new URL(leaguePath(season, leagueId), READ_ORIGIN);
  url.searchParams.set("view", "mMatchupScore");
  url.searchParams.set("matchupPeriodId", String(matchupPeriodId));
  return url.toString();
}

export function leaguePendingTransactionsUrl(season: number, leagueId: number): string {
  const url = new URL(leaguePath(season, leagueId), READ_ORIGIN);
  url.searchParams.set("view", "mPendingTransactions");
  return url.toString();
}

export function leagueWriteUrl(season: number, leagueId: number): string {
  return new URL(`${leaguePath(season, leagueId)}/transactions/`, WRITE_ORIGIN).toString();
}
