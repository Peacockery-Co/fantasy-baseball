import type { ScoringItem } from "./espn/types";

export function formatRecord(wins: number, losses: number, ties: number): string {
  return ties > 0 ? `${wins}-${losses}-${ties}` : `${wins}-${losses}`;
}

export function formatPercentage(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return value.toFixed(3).replace(/^0/, "");
}

export function formatGamesBack(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "—";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function formatPoints(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return Number.isInteger(value) ? value.toFixed(1) : value.toFixed(1);
}

export function formatSynced(date: Date): string {
  return (
    new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(date) + " UTC"
  );
}

export function injuryPresentation(status: string): { text: string; tone: "ok" | "warn" | "bad" } {
  switch (status) {
    case "ACTIVE":
      return { text: "Active", tone: "ok" };
    case "DAY_TO_DAY":
      return { text: "DTD", tone: "warn" };
    case "OUT":
      return { text: "OUT", tone: "bad" };
    case "INJURY_RESERVE":
    case "FIFTEEN_DAY_DL":
    case "SIXTY_DAY_DL":
    case "SEVENTY_FIVE_DAY_DL":
      return { text: "IL", tone: "bad" };
    case "SUSPENSION":
      return { text: "SUSP", tone: "bad" };
    default:
      return { text: status.replaceAll("_", " "), tone: "ok" };
  }
}

export function numericMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "number" && Number.isFinite(entry)) out[key] = entry;
  }
  return out;
}

export function scoreMap(value: unknown): Record<string, { score: number; result: string | null; ineligible: boolean }> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, { score: number; result: string | null; ineligible: boolean }> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const result = typeof record.result === "string" ? record.result : null;
    out[key] = {
      score: typeof record.score === "number" ? record.score : 0,
      result,
      ineligible: record.ineligible === true,
    };
  }
  return out;
}

export function categoryColumns(items: ScoringItem[]): ScoringItem[] {
  return items.filter((item) => Number.isFinite(item.statId));
}

const BADGE_COLORS = ["#1d4e89", "#0f6e56", "#8a4b08", "#6d28d9", "#9f1239", "#0f4c5c", "#3f6212", "#9a3412"];

export function badgeColor(teamId: number): string {
  return BADGE_COLORS[Math.abs(teamId) % BADGE_COLORS.length];
}
