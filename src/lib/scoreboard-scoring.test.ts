import { describe, expect, it } from "vitest";
import { buildSampleLeague } from "./sample-league";
import { scoreCategoryPeriod, type CategoryLine } from "./scoreboard-scoring";

function line(
  teamId: number,
  stats: Record<string, { score: number; result: "WIN" | "LOSS" | "TIE" | null; ineligible?: boolean }>,
): CategoryLine {
  const scores: CategoryLine["scores"] = {};
  for (const [statId, stat] of Object.entries(stats)) {
    scores[statId] = { score: stat.score, result: stat.result, ineligible: stat.ineligible === true };
  }
  return { teamId, scores };
}

describe("scoreCategoryPeriod", () => {
  const items = [
    { statId: 5, isReverseItem: false },
    { statId: 47, isReverseItem: true },
  ];

  it("adds a league point for a top-four finish on top of the head-to-head win", () => {
    const lines = [
      line(1, { "5": { score: 12, result: "WIN" }, "47": { score: 2.4, result: "WIN" } }),
      line(2, { "5": { score: 9, result: "LOSS" }, "47": { score: 3.1, result: "LOSS" } }),
      line(3, { "5": { score: 8, result: "WIN" }, "47": { score: 3.4, result: "LOSS" } }),
      line(4, { "5": { score: 7, result: "LOSS" }, "47": { score: 3.8, result: "WIN" } }),
      line(5, { "5": { score: 4, result: "WIN" }, "47": { score: 4.2, result: "LOSS" } }),
      line(6, { "5": { score: 1, result: "LOSS" }, "47": { score: 5.5, result: "WIN" } }),
    ];
    const scored = scoreCategoryPeriod(lines, items);

    expect(scored.possible).toBe(4);
    expect(scored.leaguePoint(1, 5)).toBe(true);
    expect(scored.leaguePoint(4, 5)).toBe(true);
    expect(scored.leaguePoint(5, 5)).toBe(false);
    expect(scored.leaguePoint(1, 47)).toBe(true);
    expect(scored.leaguePoint(4, 47)).toBe(true);
    expect(scored.leaguePoint(5, 47)).toBe(false);
    expect(scored.total(1)).toBe(4);
    expect(scored.total(2)).toBe(2);
    expect(scored.total(6)).toBe(1);
    expect(scored.record(1)).toEqual({ wins: 4, losses: 0, ties: 0 });
    expect(scored.record(2)).toEqual({ wins: 2, losses: 2, ties: 0 });
    expect(scored.record(6)).toEqual({ wins: 1, losses: 3, ties: 0 });
    expect(scored.record(1).wins + scored.record(1).losses + scored.record(1).ties).toBe(scored.possible);
  });

  it("counts a head-to-head tie separately from a league loss", () => {
    const lines = [
      line(1, { "5": { score: 8, result: "TIE" } }),
      line(2, { "5": { score: 8, result: "TIE" } }),
      line(3, { "5": { score: 3, result: "LOSS" } }),
      line(4, { "5": { score: 2, result: "LOSS" } }),
      line(5, { "5": { score: 1, result: "LOSS" } }),
    ];
    const scored = scoreCategoryPeriod(lines, [{ statId: 5, isReverseItem: false }]);

    expect(scored.record(1)).toEqual({ wins: 1, losses: 0, ties: 1 });
    expect(scored.record(5)).toEqual({ wins: 0, losses: 2, ties: 0 });
  });

  it("gives the league point to every team tied at the top-four cutoff", () => {
    const lines = [10, 9, 8, 7, 7, 6].map((score, index) =>
      line(index + 1, { "5": { score, result: "LOSS" } }),
    );
    const scored = scoreCategoryPeriod(lines, [{ statId: 5, isReverseItem: false }]);

    expect(scored.leaguePoint(4, 5)).toBe(true);
    expect(scored.leaguePoint(5, 5)).toBe(true);
    expect(scored.leaguePoint(6, 5)).toBe(false);
  });

  it("does not let an ineligible stat take a top-four place or earn a point", () => {
    const lines = [
      line(1, { "47": { score: 0.5, result: "WIN", ineligible: true } }),
      line(2, { "47": { score: 2, result: "LOSS" } }),
      line(3, { "47": { score: 3, result: "LOSS" } }),
      line(4, { "47": { score: 4, result: "LOSS" } }),
      line(5, { "47": { score: 5, result: "LOSS" } }),
      line(6, { "47": { score: 6, result: "WIN" } }),
    ];
    const scored = scoreCategoryPeriod(lines, [{ statId: 47, isReverseItem: true }]);

    expect(scored.leaguePoint(1, 47)).toBe(false);
    expect(scored.total(1)).toBe(0);
    expect(scored.record(1)).toEqual({ wins: 0, losses: 2, ties: 0 });
    expect(scored.leaguePoint(5, 47)).toBe(true);
    expect(scored.leaguePoint(6, 47)).toBe(false);
  });

  it("ranks the sample week's run totals and keeps the best four", () => {
    const league = buildSampleLeague();
    const lines = league.matchups
      .filter((matchup) => matchup.matchupPeriodId === 1)
      .flatMap((matchup) => {
        const rows: CategoryLine[] = [{ teamId: matchup.homeTeamEspnId, scores: matchup.homeScoreByStat }];
        if (matchup.awayTeamEspnId != null) {
          rows.push({ teamId: matchup.awayTeamEspnId, scores: matchup.awayScoreByStat });
        }
        return rows;
      });
    const scored = scoreCategoryPeriod(lines, league.scoringItems);

    expect(scored.possible).toBe(20);
    expect([5, 4, 1, 3].every((teamId) => scored.leaguePoint(teamId, 20))).toBe(true);
    expect(scored.leaguePoint(2, 20)).toBe(false);
    expect(scored.leaguePoint(6, 20)).toBe(false);
  });
});
