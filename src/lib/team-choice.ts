/**
 * Which team the extension last reported for this browser. A display preference only: it is not proof of identity,
 * and nothing that changes data may rely on it. ESPN decides who can trade.
 */
export const TEAM_COOKIE = "fba_team";

export function parseTeamChoice(value: string | undefined): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Browser only. */
export function rememberTeam(espnTeamId: number): void {
  document.cookie = `${TEAM_COOKIE}=${espnTeamId}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
}
