import { describe, expect, it } from "vitest";
import {
  formatMatchupPeriodLabel,
  scoringPeriodDatesFromSchedule,
  scoringPeriodIdsFromMatchup,
} from "./scoring-period-dates";

describe("scoringPeriodDatesFromSchedule", () => {
  it("keeps the earliest first pitch for each scoring period in Eastern time", () => {
    const dates = scoringPeriodDatesFromSchedule({
      settings: {
        proTeams: [
          {
            proGamesByScoringPeriod: {
              "118": [{ date: Date.parse("2026-07-20T22:40:00Z") }],
              "119": [{ date: Date.parse("2026-07-21T22:40:00Z") }],
            },
          },
          {
            proGamesByScoringPeriod: {
              "118": [{ date: Date.parse("2026-07-20T16:10:00Z") }],
            },
          },
        ],
      },
    });
    expect(dates).toEqual({
      "118": "2026-07-20",
      "119": "2026-07-21",
    });
  });
});

describe("formatMatchupPeriodLabel", () => {
  it("matches ESPN week labels", () => {
    expect(
      formatMatchupPeriodLabel(16, [118, 119, 120, 121, 122, 123, 124], {
        "118": "2026-07-20",
        "119": "2026-07-21",
        "124": "2026-07-26",
      }),
    ).toBe("Matchup 16 (Jul 20 - 26)");
  });

  it("falls back to the matchup number when dates are missing", () => {
    expect(formatMatchupPeriodLabel(4, [10], {})).toBe("Matchup 4");
  });
});

describe("scoringPeriodIdsFromMatchup", () => {
  it("collects scoring periods from both sides", () => {
    expect(
      scoringPeriodIdsFromMatchup({
        homePointsByPeriod: { "118": 0, "119": 1 },
        awayPointsByPeriod: { "119": 2, "120": 3 },
      }),
    ).toEqual([118, 119, 120]);
  });
});
