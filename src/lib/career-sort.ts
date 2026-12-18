import { categoryAward, type SeasonRow } from "./archive";

export type CareerSortKey =
  | "manager"
  | "awards"
  | "season"
  | "rank"
  | "wins"
  | "losses"
  | "ties"
  | "pct"
  | "gb"
  | "pf"
  | "pa"
  | "streak"
  | `stat:${number}`;

export type CareerSortDirection = "asc" | "desc";

export type CareerSort = {
  key: CareerSortKey;
  direction: CareerSortDirection;
};

/** First click puts the better value first: low rank, losses, games back, and points against; high everything else. */
const ASCENDING_FIRST = new Set<CareerSortKey>(["manager", "rank", "losses", "gb", "pa"]);

export function statSortKey(statId: number): CareerSortKey {
  return `stat:${statId}`;
}

export function defaultCareerSortDirection(key: CareerSortKey, reverseStatIds: ReadonlySet<number>): CareerSortDirection {
  const statId = statIdFromKey(key);
  if (statId != null) return reverseStatIds.has(statId) ? "asc" : "desc";
  return ASCENDING_FIRST.has(key) ? "asc" : "desc";
}

export function careerRecordParts(row: Pick<SeasonRow, "wins" | "losses" | "ties" | "record">): {
  wins: number | null;
  losses: number | null;
  ties: number | null;
} {
  if (row.wins != null && row.losses != null) {
    return { wins: row.wins, losses: row.losses, ties: row.ties ?? 0 };
  }
  const [wins, losses, ties] = row.record.split("-").map((part) => Number(part));
  return {
    wins: Number.isFinite(wins) ? wins : null,
    losses: Number.isFinite(losses) ? losses : null,
    ties: Number.isFinite(ties) ? ties : row.record.includes("-") ? 0 : null,
  };
}

export function careerPercentage(row: Pick<SeasonRow, "percentage" | "wins" | "losses" | "ties" | "record">): number | null {
  if (typeof row.percentage === "number" && Number.isFinite(row.percentage)) return row.percentage;
  const { wins, losses, ties } = careerRecordParts(row);
  const games = (wins ?? 0) + (losses ?? 0) + (ties ?? 0);
  if (wins == null || games === 0) return null;
  return wins / games;
}

/** One standings row per team-season, ordered by a column. Missing values stay last either way. */
export function sortCareerRows(rows: SeasonRow[], sort: CareerSort): SeasonRow[] {
  return [...rows].sort((a, b) => compareRows(a, b, sort));
}

function compareRows(a: SeasonRow, b: SeasonRow, sort: CareerSort): number {
  const diff = sort.key === "awards" ? compareAwards(a, b, sort.direction) : compareMetric(metric(a, sort.key), metric(b, sort.key), sort.direction);
  if (diff !== 0) return diff;
  return (
    b.season - a.season ||
    (rankOf(a) ?? Number.POSITIVE_INFINITY) - (rankOf(b) ?? Number.POSITIVE_INFINITY) ||
    a.ownerName.localeCompare(b.ownerName, "en", { sensitivity: "base" }) ||
    a.espnTeamId - b.espnTeamId
  );
}

function compareAwards(a: SeasonRow, b: SeasonRow, direction: CareerSortDirection): number {
  const parts = (row: SeasonRow) => [
    Number(row.leagueChampionship) + Number(row.regularSeasonTitle) + Number(row.playoffAppearance),
    row.leagueChampionship ? 1 : 0,
    row.regularSeasonTitle ? 1 : 0,
    row.playoffAppearance ? 1 : 0,
  ];
  const left = parts(a);
  const right = parts(b);
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] === right[index]) continue;
    const diff = left[index] - right[index];
    return direction === "asc" ? diff : -diff;
  }
  return 0;
}

function compareMetric(a: number | string | null, b: number | string | null, direction: CareerSortDirection): number {
  const aMissing = a == null || a === "";
  const bMissing = b == null || b === "";
  if (aMissing || bMissing) {
    if (aMissing && bMissing) return 0;
    return aMissing ? 1 : -1;
  }
  const diff =
    typeof a === "string" || typeof b === "string"
      ? String(a).localeCompare(String(b), "en", { sensitivity: "base", numeric: true })
      : a - b;
  if (diff === 0) return 0;
  return direction === "asc" ? diff : -diff;
}

function metric(row: SeasonRow, key: CareerSortKey): number | string | null {
  switch (key) {
    case "manager":
      return row.ownerName.trim() || null;
    case "awards":
      return null;
    case "season":
      return row.season;
    case "rank":
      return rankOf(row);
    case "wins":
      return careerRecordParts(row).wins;
    case "losses":
      return careerRecordParts(row).losses;
    case "ties":
      return careerRecordParts(row).ties;
    case "pct":
      return careerPercentage(row);
    case "gb":
      return finite(row.gamesBack);
    case "pf":
      return finite(row.pointsFor);
    case "pa":
      return finite(row.pointsAgainst);
    case "streak":
      return streakValue(row.streak);
    default: {
      const statId = statIdFromKey(key);
      if (statId == null) return null;
      return statMetric(row, statId);
    }
  }
}

function rankOf(row: Pick<SeasonRow, "standing" | "place">): number | null {
  if (typeof row.standing === "number" && Number.isFinite(row.standing)) return row.standing;
  const value = Number.parseInt(row.place, 10);
  return Number.isFinite(value) ? value : null;
}

/** Win streaks lead, then ties, then shorter losing streaks. */
function streakValue(streak: string | undefined): number | null {
  const text = streak?.trim();
  if (!text || text === "—") return null;
  const match = /^([WLT])(\d+)$/i.exec(text);
  if (!match) return null;
  const length = Number(match[2]);
  if (!Number.isFinite(length)) return null;
  const kind = match[1].toUpperCase();
  if (kind === "W") return 1_000 + length;
  if (kind === "T") return length;
  return -length;
}

function statMetric(row: SeasonRow, statId: number): number | null {
  const stored = finite(row.valuesByStat?.[String(statId)]);
  if (stored != null) return stored;
  const mark = categoryAward(row, statId)?.mark;
  if (!mark) return null;
  const parsed = Number(mark);
  return Number.isFinite(parsed) ? parsed : null;
}

function finite(value: number | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function statIdFromKey(key: CareerSortKey): number | null {
  if (!key.startsWith("stat:")) return null;
  const statId = Number(key.slice(5));
  return Number.isFinite(statId) ? statId : null;
}
