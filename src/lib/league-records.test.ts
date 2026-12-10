import { describe, expect, it } from "vitest";
import { leagueRecordSections } from "./league-records";

function section(id: string) {
  const found = leagueRecordSections.find((entry) => entry.id === id);
  if (!found) throw new Error(`Missing record section ${id}`);
  return found;
}

describe("league record book", () => {
  it("keeps every mark published on the league records page", () => {
    expect(leagueRecordSections.map((entry) => entry.records.length)).toEqual([5, 6, 6, 2, 15]);
    expect(new Set(leagueRecordSections.flatMap((entry) => entry.records.map((record) => record.id))).size).toBe(
      34,
    );
  });

  it("records the single-season and weekly highs from the published book", () => {
    const wins = section("single-season-matchup").records.find((record) => record.id === "most-wins");
    const steals = section("single-season-hitting").records.find((record) => record.id === "season-sb");
    const judge = section("player-rater").records.find((record) => record.id === "rater-hitter");
    const weekRuns = section("weekly").records.find((record) => record.id === "week-runs");

    expect(wins).toMatchObject({ mark: "171 wins", season: 2019, manager: "Michael Cook" });
    expect(steals).toMatchObject({ mark: "233", season: 2026, manager: "Trevor Ferguson" });
    expect(judge).toMatchObject({ player: "Aaron Judge", mark: "28.87", season: 2022 });
    expect(weekRuns).toMatchObject({ mark: "72", when: "Week 11", season: 2019, team: "#PuigYourFriend" });
  });
});
