import { describe, expect, it } from "vitest";
import { defaultCareerSortDirection, sortCareerRows, statSortKey, type CareerSort } from "./career-sort";
import type { SeasonRow } from "./archive";

function row(partial: Partial<SeasonRow> & Pick<SeasonRow, "ownerName" | "espnTeamId">): SeasonRow {
  return {
    season: 2024,
    teamName: partial.ownerName,
    abbrev: "TEAM",
    record: "10-4",
    place: "1st",
    leagueId: "league",
    playoffAppearance: false,
    regularSeasonTitle: false,
    leagueChampionship: false,
    ...partial,
  };
}

function names(rows: SeasonRow[], sort: CareerSort): string[] {
  return sortCareerRows(rows, sort).map((item) => item.ownerName);
}

describe("career sort", () => {
  const rows = [
    row({ ownerName: "Cara", espnTeamId: 3, wins: 8, losses: 6, standing: 2, pointsFor: 1100, gamesBack: 2, streak: "L2" }),
    row({ ownerName: "Alex", espnTeamId: 1, wins: 12, losses: 2, standing: 1, pointsFor: 1400, gamesBack: 0, streak: "W3", percentage: 0.857 }),
    row({ ownerName: "Blake", espnTeamId: 2, wins: 4, losses: 10, standing: 3, pointsFor: 900, gamesBack: 8, streak: "W1" }),
  ];

  it("opens each column in the direction that leads with the better value", () => {
    expect(defaultCareerSortDirection("wins", new Set())).toBe("desc");
    expect(defaultCareerSortDirection("losses", new Set())).toBe("asc");
    expect(defaultCareerSortDirection("manager", new Set())).toBe("asc");
    expect(defaultCareerSortDirection("rank", new Set())).toBe("asc");
    expect(defaultCareerSortDirection(statSortKey(5), new Set())).toBe("desc");
    expect(defaultCareerSortDirection(statSortKey(47), new Set([47]))).toBe("asc");
  });

  it("sorts wins high to low and keeps a missing total last", () => {
    const withGap = [...rows, row({ ownerName: "Drew", espnTeamId: 4, record: "—", wins: undefined, losses: undefined })];
    expect(names(withGap, { key: "wins", direction: "desc" })).toEqual(["Alex", "Cara", "Blake", "Drew"]);
    expect(names(withGap, { key: "wins", direction: "asc" })).toEqual(["Blake", "Cara", "Alex", "Drew"]);
  });

  it("sorts losses and rank from best to worst on the first direction", () => {
    expect(names(rows, { key: "losses", direction: "asc" })).toEqual(["Alex", "Cara", "Blake"]);
    expect(names(rows, { key: "rank", direction: "asc" })).toEqual(["Alex", "Cara", "Blake"]);
  });

  it("sorts managers alphabetically and categories by their stored total", () => {
    expect(names(rows, { key: "manager", direction: "asc" })).toEqual(["Alex", "Blake", "Cara"]);
    expect(names(rows, { key: "manager", direction: "desc" })).toEqual(["Cara", "Blake", "Alex"]);

    const counted = [
      row({ ownerName: "Cara", espnTeamId: 3, valuesByStat: { "5": 10, "47": 3.2 } }),
      row({ ownerName: "Alex", espnTeamId: 1, valuesByStat: { "5": 40, "47": 2.4 } }),
      row({ ownerName: "Blake", espnTeamId: 2, valuesByStat: { "5": 25, "47": 5.1 } }),
    ];
    expect(names(counted, { key: statSortKey(5), direction: "desc" })).toEqual(["Alex", "Blake", "Cara"]);
    expect(names(counted, { key: statSortKey(47), direction: "asc" })).toEqual(["Alex", "Cara", "Blake"]);
  });

  it("uses the published award mark when a season total was not stored", () => {
    const awarded = [
      row({
        ownerName: "Michael Cook",
        espnTeamId: 1,
        season: 2019,
        teamName: "Colome Badd",
        valuesByStat: {},
      }),
      row({ ownerName: "Trevor Ferguson", espnTeamId: 2, season: 2019, teamName: "Open Urias", valuesByStat: { "20": 900 } }),
    ];
    expect(names(awarded, { key: statSortKey(20), direction: "desc" })).toEqual(["Michael Cook", "Trevor Ferguson"]);
  });

  it("leaves a blank category total at the bottom in either direction", () => {
    const counted = [
      row({ ownerName: "Alex", espnTeamId: 1, valuesByStat: { "5": 10 } }),
      row({ ownerName: "Blake", espnTeamId: 2, valuesByStat: {} }),
      row({ ownerName: "Cara", espnTeamId: 3, valuesByStat: { "5": 30 } }),
    ];
    expect(names(counted, { key: statSortKey(5), direction: "desc" })).toEqual(["Cara", "Alex", "Blake"]);
    expect(names(counted, { key: statSortKey(5), direction: "asc" })).toEqual(["Alex", "Cara", "Blake"]);
  });

  it("sorts streaks from the longest win streak to the longest losing streak", () => {
    const streaks = [
      row({ ownerName: "Loss", espnTeamId: 1, streak: "L4" }),
      row({ ownerName: "Win", espnTeamId: 2, streak: "W5" }),
      row({ ownerName: "Short win", espnTeamId: 3, streak: "W1" }),
      row({ ownerName: "None", espnTeamId: 4, streak: "—" }),
      row({ ownerName: "Tie", espnTeamId: 5, streak: "T2" }),
    ];
    expect(names(streaks, { key: "streak", direction: "desc" })).toEqual(["Win", "Short win", "Tie", "Loss", "None"]);
  });

  it("sorts awards by how many icons a season earned, then by title", () => {
    const awarded = [
      row({ ownerName: "Playoffs", espnTeamId: 1, playoffAppearance: true }),
      row({ ownerName: "Champion", espnTeamId: 2, leagueChampionship: true, playoffAppearance: true }),
      row({ ownerName: "Title", espnTeamId: 3, regularSeasonTitle: true }),
      row({ ownerName: "None", espnTeamId: 4 }),
    ];
    expect(names(awarded, { key: "awards", direction: "desc" })).toEqual(["Champion", "Title", "Playoffs", "None"]);
    expect(names(awarded, { key: "awards", direction: "asc" })).toEqual(["None", "Playoffs", "Title", "Champion"]);
  });

  it("breaks ties by newer season, then better rank, and does not rewrite the original list", () => {
    const tied = [
      row({ ownerName: "Older", espnTeamId: 1, season: 2020, wins: 10, standing: 1 }),
      row({ ownerName: "Newer", espnTeamId: 2, season: 2024, wins: 10, standing: 4 }),
    ];
    const original = tied.map((item) => item.ownerName);
    expect(names(tied, { key: "wins", direction: "desc" })).toEqual(["Newer", "Older"]);
    expect(tied.map((item) => item.ownerName)).toEqual(original);
  });
});
