import type { ScoringItem } from "./espn/types";

/** League places that earn the extra point on top of the head-to-head result. */
export const LEAGUE_POINT_PLACES = 4;

export type CategoryStat = {
  score: number;
  result: string | null;
  ineligible: boolean;
};

export type CategoryLine = {
  teamId: number;
  scores: Record<string, CategoryStat>;
};

export type CategoryRecord = {
  wins: number;
  losses: number;
  ties: number;
};

export type CategoryPeriodScore = {
  total(teamId: number): number;
  record(teamId: number): CategoryRecord;
  leaguePoint(teamId: number, statId: number): boolean;
  possible: number;
};

const EMPTY_RECORD: CategoryRecord = { wins: 0, losses: 0, ties: 0 };

function eligibleScore(stat: Pick<CategoryStat, "score" | "ineligible"> | undefined): number | null {
  if (!stat || stat.ineligible || !Number.isFinite(stat.score)) return null;
  return stat.score;
}

/**
 * Each scoring stat is worth two points: one for winning the matchup, and one
 * for finishing in the league's top four. Ties at the cutoff all earn the league point.
 * Ineligible stats are left out of the ranking and earn neither point.
 */
export function scoreCategoryPeriod(
  lines: CategoryLine[],
  items: Pick<ScoringItem, "statId" | "isReverseItem">[],
): CategoryPeriodScore {
  const leaguePoints = new Map<number, Set<number>>();

  for (const item of items) {
    const key = String(item.statId);
    const values = lines.map((line) => eligibleScore(line.scores[key]));
    lines.forEach((line, index) => {
      const value = values[index];
      if (value === null) return;
      const better = values.filter((other) => {
        if (other === null) return false;
        return item.isReverseItem ? other < value : other > value;
      }).length;
      if (better + 1 > LEAGUE_POINT_PLACES) return;
      const won = leaguePoints.get(line.teamId) ?? new Set<number>();
      won.add(item.statId);
      leaguePoints.set(line.teamId, won);
    });
  }

  const records = new Map<number, CategoryRecord>();
  for (const line of lines) {
    const record = records.get(line.teamId) ?? { wins: 0, losses: 0, ties: 0 };
    for (const item of items) {
      const stat = line.scores[String(item.statId)];
      const eligible = Boolean(stat) && !stat?.ineligible;
      if (eligible && stat?.result === "WIN") record.wins += 1;
      else if (eligible && stat?.result === "TIE") record.ties += 1;
      else record.losses += 1;

      if (leaguePoints.get(line.teamId)?.has(item.statId)) record.wins += 1;
      else record.losses += 1;
    }
    records.set(line.teamId, record);
  }

  return {
    total(teamId: number) {
      return records.get(teamId)?.wins ?? 0;
    },
    record(teamId: number) {
      return records.get(teamId) ?? EMPTY_RECORD;
    },
    leaguePoint(teamId: number, statId: number) {
      return leaguePoints.get(teamId)?.has(statId) ?? false;
    },
    possible: items.length * 2,
  };
}
