import { statLabel as labelForStat } from "./constants";
import type { ParsedTeam } from "./types";

const AVERAGE_STYLE = new Set([2, 9, 17, 18, 38]);
const TWO_DECIMALS = new Set([41, 47, 49, 55, 59, 71, 82]);

export function formatStatValue(statId: number, value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (AVERAGE_STYLE.has(statId)) {
    const fixed = value.toFixed(3);
    return value < 1 ? fixed.replace(/^0/, "") : fixed;
  }
  if (TWO_DECIMALS.has(statId)) return value.toFixed(2);
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(1);
}

export function statLabel(statId: number): string {
  return labelForStat(statId);
}

export function usesCategoryScores(scoringType: string): boolean {
  return (
    scoringType === "H2H_CATEGORY" ||
    scoringType === "H2H_MOST_CATEGORIES" ||
    scoringType === "ROTO"
  );
}

export function usesHeadToHead(scoringType: string): boolean {
  return scoringType.startsWith("H2H");
}

export function scoringTypeLabel(scoringType: string): string {
  switch (scoringType) {
    case "H2H_CATEGORY":
      return "Head-to-Head Categories";
    case "H2H_MOST_CATEGORIES":
      return "Head-to-Head Most Categories";
    case "H2H_POINTS":
      return "Head-to-Head Points";
    case "POINTS":
      return "Points";
    case "ROTO":
      return "Rotisserie";
    default:
      return scoringType.replaceAll("_", " ");
  }
}

type Rankable = Pick<
  ParsedTeam,
  "espnTeamId" | "wins" | "percentage" | "pointsFor" | "seasonPoints" | "rankCalculatedFinal"
>;

export function rankTeams<T extends Rankable>(teams: T[], scoringType: string): T[] {
  const rotoLike = scoringType === "ROTO" || scoringType === "POINTS";
  return [...teams].sort((a, b) => {
    if (rotoLike) {
      return (
        b.seasonPoints - a.seasonPoints ||
        b.pointsFor - a.pointsFor ||
        (a.rankCalculatedFinal ?? 999) - (b.rankCalculatedFinal ?? 999) ||
        a.espnTeamId - b.espnTeamId
      );
    }
    return (
      b.wins - a.wins ||
      b.percentage - a.percentage ||
      b.pointsFor - a.pointsFor ||
      a.espnTeamId - b.espnTeamId
    );
  });
}

export function standingPoints(
  team: Pick<ParsedTeam, "seasonPoints" | "pointsFor">,
  scoringType: string,
): number {
  if (scoringType === "ROTO" || scoringType === "POINTS") {
    return team.seasonPoints || team.pointsFor;
  }
  return team.pointsFor;
}
