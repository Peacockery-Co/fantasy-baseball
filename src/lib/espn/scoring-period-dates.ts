const DATE_ZONE = "America/New_York";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function calendarDate(stamp: number): string | null {
  if (!Number.isFinite(stamp) || stamp <= 0) return null;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: DATE_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(stamp));
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) return null;
  return `${year}-${month}-${day}`;
}

/** Earliest first-pitch date for each ESPN scoring period, as YYYY-MM-DD in US Eastern time. */
export function scoringPeriodDatesFromSchedule(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {};
  const settings = isRecord(raw.settings) ? raw.settings : {};
  const teams = Array.isArray(settings.proTeams) ? settings.proTeams.filter(isRecord) : [];
  const earliest = new Map<number, number>();

  for (const team of teams) {
    const byPeriod = isRecord(team.proGamesByScoringPeriod) ? team.proGamesByScoringPeriod : {};
    for (const [periodKey, games] of Object.entries(byPeriod)) {
      const period = Number(periodKey);
      if (!Number.isInteger(period) || period <= 0 || !Array.isArray(games)) continue;
      for (const game of games) {
        if (!isRecord(game) || typeof game.date !== "number") continue;
        const previous = earliest.get(period);
        if (previous == null || game.date < previous) earliest.set(period, game.date);
      }
    }
  }

  const dates: Record<string, string> = {};
  for (const [period, stamp] of earliest) {
    const date = calendarDate(stamp);
    if (date) dates[String(period)] = date;
  }
  return dates;
}

export function readScoringPeriodDates(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  const dates: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry)) dates[key] = entry;
  }
  return dates;
}

function monthDay(isoDate: string): { month: string; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const date = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return {
    month: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date),
    day: Number(match[3]),
  };
}

export function formatMatchupPeriodLabel(
  period: number,
  scoringPeriodIds: number[],
  dates: Record<string, string>,
): string {
  const days = [...new Set(scoringPeriodIds)]
    .map((id) => dates[String(id)])
    .filter((value): value is string => Boolean(value))
    .sort();
  if (days.length === 0) return `Matchup ${period}`;
  const start = monthDay(days[0]);
  const end = monthDay(days[days.length - 1]);
  if (!start || !end) return `Matchup ${period}`;
  const range =
    start.month === end.month && days[0].slice(0, 7) === days[days.length - 1].slice(0, 7)
      ? `${start.month} ${start.day} - ${end.day}`
      : `${start.month} ${start.day} - ${end.month} ${end.day}`;
  return `Matchup ${period} (${range})`;
}

export function scoringPeriodIdsFromMatchup(matchup: {
  homePointsByPeriod: unknown;
  awayPointsByPeriod: unknown;
}): number[] {
  const ids = new Set<number>();
  for (const value of [matchup.homePointsByPeriod, matchup.awayPointsByPeriod]) {
    if (!isRecord(value)) continue;
    for (const key of Object.keys(value)) {
      const id = Number(key);
      if (Number.isInteger(id) && id > 0) ids.add(id);
    }
  }
  return [...ids].sort((a, b) => a - b);
}
