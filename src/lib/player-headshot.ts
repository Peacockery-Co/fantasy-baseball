const HEADSHOT_WIDTH = 120;
const HEADSHOT_HEIGHT = 87;

/** ESPN fantasy baseball player IDs match the athlete IDs used by ESPN headshots. */
export function playerHeadshotUrl(espnPlayerId: number): string | null {
  if (!Number.isInteger(espnPlayerId) || espnPlayerId <= 0) return null;
  return `https://a.espncdn.com/combiner/i?img=/i/headshots/mlb/players/full/${espnPlayerId}.png&w=${HEADSHOT_WIDTH}&h=${HEADSHOT_HEIGHT}`;
}
