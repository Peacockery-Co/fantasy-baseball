import { describe, expect, it } from "vitest";
import { compareScoringStats } from "./season-compare";

const teams = [
  { espnTeamId: 1, valuesByStat: { "5": 40, "47": 4.2 } },
  { espnTeamId: 2, valuesByStat: { "5": 40, "47": 3.1 } },
  { espnTeamId: 3, valuesByStat: { "5": 12, "47": 5 } },
];

describe("compareScoringStats", () => {
  it("ranks higher counting stats better and lower rate stats better when reversed", () => {
    const rows = compareScoringStats(teams, 2, [
      { statId: 5, isReverseItem: false },
      { statId: 47, isReverseItem: true },
    ]);
    expect(rows).toEqual([
      { statId: 5, value: 40, rank: 1, of: 3, isReverseItem: false },
      { statId: 47, value: 3.1, rank: 1, of: 3, isReverseItem: true },
    ]);
    const last = compareScoringStats(teams, 3, [{ statId: 5, isReverseItem: false }]);
    expect(last[0].rank).toBe(3);
  });

  it("ranks a missing value last", () => {
    const rows = compareScoringStats(
      [...teams, { espnTeamId: 4, valuesByStat: {} }],
      4,
      [{ statId: 5, isReverseItem: false }],
    );
    expect(rows[0]).toMatchObject({ value: null, rank: 4, of: 4 });
  });
});
