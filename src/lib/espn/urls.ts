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

/** Completed transactions for one scoring period. The type filter is an `x-fantasy-filter` header. */
export function leagueTransactionsUrl(season: number, leagueId: number, scoringPeriodId: number): string {
  const url = new URL(leaguePath(season, leagueId), READ_ORIGIN);
  url.searchParams.set("view", "mTransactions2");
  url.searchParams.set("scoringPeriodId", String(scoringPeriodId));
  return url.toString();
}

export function leagueDraftUrl(season: number, leagueId: number): string {
  const url = new URL(leaguePath(season, leagueId), READ_ORIGIN);
  url.searchParams.set("view", "mDraftDetail");
  return url.toString();
}

export function leaguePlayerNamesUrl(season: number, leagueId: number): string {
  const url = new URL(leaguePath(season, leagueId), READ_ORIGIN);
  url.searchParams.set("view", "kona_player_info");
  return url.toString();
}

export function leagueTradeActivityUrl(season: number, leagueId: number): string {
  const url = new URL(`${leaguePath(season, leagueId)}/communication/`, READ_ORIGIN);
  url.searchParams.set("view", "kona_league_communication");
  return url.toString();
}

export function leagueWriteUrl(season: number, leagueId: number): string {
  return new URL(`${leaguePath(season, leagueId)}/transactions/`, WRITE_ORIGIN).toString();
}

export function leagueTeamUrl(season: number, leagueId: number): string {
  const url = new URL(leaguePath(season, leagueId), READ_ORIGIN);
  url.searchParams.set("view", "mTeam");
  return url.toString();
}

/** Pro schedule used to label each scoring period with its calendar date. */
export function seasonScheduleUrl(season: number): string {
  const url = new URL(`/apis/v3/games/flb/seasons/${season}`, READ_ORIGIN);
  url.searchParams.set("view", "proTeamSchedules_wl");
  return url.toString();
}
