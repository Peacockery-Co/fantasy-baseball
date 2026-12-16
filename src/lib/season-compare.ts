import type { ScoringItem } from "./espn/types";

export interface StatStanding {
  statId: number;
  value: number | null;
  rank: number;
  of: number;
  isReverseItem: boolean;
}

type StatTeam = {
  espnTeamId: number;
  valuesByStat: Record<string, number>;
};

function valueOf(team: StatTeam, statId: number): number | null {
  const value = team.valuesByStat[String(statId)];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function compareScoringStats(
  teams: StatTeam[],
  espnTeamId: number,
  scoringItems: Pick<ScoringItem, "statId" | "isReverseItem">[],
): StatStanding[] {
  const mine = teams.find((team) => team.espnTeamId === espnTeamId);
  if (!mine || scoringItems.length === 0) return [];
  const of = teams.length;

  return scoringItems.map((item) => {
    const value = valueOf(mine, item.statId);
    const ranked = teams.map((team) => valueOf(team, item.statId));
    const better = ranked.filter((other) => {
      if (other === null) return false;
      if (value === null) return true;
      return item.isReverseItem ? other < value : other > value;
    }).length;
    return {
      statId: item.statId,
      value,
      rank: better + 1,
      of,
      isReverseItem: item.isReverseItem,
    };
  });
}
