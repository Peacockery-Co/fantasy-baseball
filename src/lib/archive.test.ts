import { describe, expect, it } from "vitest";
import {
  careerEntriesFor,
  careerRowsFor,
  categoryAward,
  historyGroupsFor,
  recordSectionsFor,
  showCareerSeason,
  showCareerTotals,
} from "./archive";
import {
  ARCHIVE_TAB_LABEL,
  ARCHIVE_TABS,
  DEFAULT_ARCHIVE_QUERY,
  archiveTabHref,
  parseArchiveQuery,
  withCurrentSeason,
  type ArchiveQuery,
} from "./archive-query";
import type { DirectoryEntry, DirectorySeasonLine } from "./team-directory";

function query(partial: Partial<ArchiveQuery> = {}): ArchiveQuery {
  return { ...DEFAULT_ARCHIVE_QUERY, ...partial };
}

function line(partial: Partial<DirectorySeasonLine> & Pick<DirectorySeasonLine, "season" | "teamName">): DirectorySeasonLine {
  return {
    abbrev: "TEAM",
    record: "10-4",
    place: "1st",
    leagueId: "league",
    espnTeamId: 1,
    playoffAppearance: true,
    regularSeasonTitle: false,
    leagueChampionship: false,
    ...partial,
  };
}

function entry(partial: Partial<DirectoryEntry> & Pick<DirectoryEntry, "id" | "ownerName" | "teamName">): DirectoryEntry {
  return {
    wins: 10,
    losses: 4,
    ties: 0,
    percentage: 0.7,
    points: 1200,
    rank: 1,
    playoffAppearances: 1,
    regularSeasonTitles: 0,
    leagueChampionships: 0,
    seasons: [line({ season: 2019, teamName: partial.teamName, espnTeamId: Number(partial.id) })],
    ...partial,
  };
}

describe("archive query", () => {
  it("opens managers before career", () => {
    expect(ARCHIVE_TABS.slice(0, 2)).toEqual(["home", "records"]);
    expect(ARCHIVE_TAB_LABEL.home).toBe("Managers");
    expect(parseArchiveQuery({}).tab).toBe("home");
    expect(parseArchiveQuery({ tab: "home" }).tab).toBe("home");
    expect(archiveTabHref("home", query())).toBe("/records?season=all");
    expect(archiveTabHref("home", withCurrentSeason(parseArchiveQuery({ tab: "home" }), 2026))).toBe("/records");
  });

  it("falls back when a filter value is unknown", () => {
    expect(parseArchiveQuery({ tab: "drafts", span: "nope", season: " 2019 " })).toMatchObject({
      tab: "home",
      span: "all",
      season: "2019",
    });
  });

  it("keeps shared filters when switching tabs", () => {
    expect(archiveTabHref("awards", query({ season: "2019", manager: "Michael Cook" }))).toBe(
      "/records?tab=awards&season=2019&manager=Michael+Cook",
    );
    expect(archiveTabHref("trades", query({ season: "2019" }))).toBe("/records?tab=trades&season=2019");
    expect(archiveTabHref("records", query())).toBe("/records?tab=records&season=all");
  });

  it("opens career and trades on the current season, and awards on every season", () => {
    expect(parseArchiveQuery({}).season).toBe("current");
    expect(withCurrentSeason(parseArchiveQuery({}), 2026).season).toBe("2026");
    expect(withCurrentSeason(parseArchiveQuery({ tab: "awards" }), 2026).season).toBe("all");
    expect(withCurrentSeason(parseArchiveQuery({ tab: "history" }), 2026)).toMatchObject({
      tab: "awards",
      season: "all",
    });
    expect(withCurrentSeason(parseArchiveQuery({ tab: "trades" }), 2026).season).toBe("2026");
    expect(withCurrentSeason(parseArchiveQuery({ season: "all" }), 2026).season).toBe("all");
    expect(withCurrentSeason(parseArchiveQuery({ season: "2019" }), 2026).season).toBe("2019");
    expect(archiveTabHref("awards", withCurrentSeason(parseArchiveQuery({}), 2026))).toBe("/records?tab=awards");
    expect(archiveTabHref("records", withCurrentSeason(parseArchiveQuery({ tab: "awards" }), 2026))).toBe(
      "/records?tab=records",
    );
  });

  it("opens winners across every season, and keeps an old results link", () => {
    expect(withCurrentSeason(parseArchiveQuery({ tab: "winners" }), 2026)).toMatchObject({
      tab: "winners",
      season: "all",
      show: "champions",
    });
    expect(withCurrentSeason(parseArchiveQuery({ tab: "winners", show: "playoffs", season: "2019" }), 2026)).toMatchObject({
      season: "2019",
      show: "playoffs",
    });
    expect(parseArchiveQuery({ show: "regular" })).toMatchObject({ tab: "winners", show: "regular" });
    expect(archiveTabHref("winners", withCurrentSeason(parseArchiveQuery({}), 2026))).toBe("/records?tab=winners");
  });
});

describe("record filters", () => {
  it("keeps hitting marks from a single season and drops weekly pitching", () => {
    const sections = recordSectionsFor(query({ span: "season", category: "hitting", season: "2026" }));
    expect(sections.map((section) => section.id)).toEqual(["single-season-hitting"]);
    expect(sections[0]?.records.map((record) => record.id)).toEqual(["season-sb"]);
  });

  it("splits weekly hitting and pitching", () => {
    const hitting = recordSectionsFor(query({ span: "weekly", category: "hitting" }));
    const pitching = recordSectionsFor(query({ span: "weekly", category: "pitching" }));
    expect(hitting[0]?.records.some((record) => record.id === "week-runs")).toBe(true);
    expect(hitting[0]?.records.some((record) => record.id === "week-ks")).toBe(false);
    expect(pitching[0]?.records.some((record) => record.id === "week-ks")).toBe(true);
    expect(pitching[0]?.records.some((record) => record.id === "week-wins-8")).toBe(true);
  });

  it("shows career totals only for all seasons and all categories", () => {
    expect(showCareerTotals(query())).toBe(true);
    expect(showCareerTotals(query({ season: "2019" }))).toBe(false);
    expect(showCareerTotals(query({ category: "hitting" }))).toBe(false);
    expect(showCareerSeason(query({ span: "career", season: "2019" }))).toBe(true);
    expect(recordSectionsFor(query({ span: "career" }))).toEqual([]);
  });
});

describe("award and history filters", () => {
  const cook = entry({
    id: "1",
    ownerName: "Michael Cook",
    teamName: "Colome Badd",
    leagueChampionships: 1,
    seasons: [
      line({
        season: 2019,
        teamName: "Colome Badd",
        espnTeamId: 1,
        leagueChampionship: true,
        regularSeasonTitle: true,
        place: "1st",
      }),
    ],
  });
  const trevor = entry({
    id: "2",
    ownerName: "Trevor Ferguson",
    teamName: "Open Urias",
    seasons: [line({ season: 2023, teamName: "Open Urias", espnTeamId: 2, place: "8th", playoffAppearance: false })],
  });

  it("groups history by manager and can keep champions only", () => {
    const seasons = historyGroupsFor([cook, trevor], query());
    expect(seasons.map((group) => group.title)).toEqual(["2023", "2019"]);

    const managers = historyGroupsFor([cook, trevor], query({ group: "manager", show: "champions" }));
    expect(managers.map((group) => group.title)).toEqual(["Michael Cook"]);
    expect(careerEntriesFor([cook, trevor], query({ manager: "Trevor Ferguson" })).map((item) => item.id)).toEqual([
      "2",
    ]);
  });

  it("marks a category cell when that manager won the season award", () => {
    expect(categoryAward({ season: 2019, ownerName: "Michael Cook", teamName: "Colome Badd" }, 20)).toEqual({
      name: "The Babe Ruth Award",
      mark: "1227",
    });
    expect(categoryAward({ season: 2019, ownerName: "michael cook", teamName: "Other" }, 20)?.name).toBe(
      "The Babe Ruth Award",
    );
    expect(categoryAward({ season: 2013, ownerName: "", teamName: "Craigslist Guy" }, 53)?.name).toBe(
      "The Cy Young Award",
    );
    expect(categoryAward({ season: 2019, ownerName: "Trevor Ferguson", teamName: "Open Urias" }, 20)).toBeNull();
  });

  it("orders a season like the league standings, not the playoff finish", () => {
    const rows = careerRowsFor(
      [
        entry({
          id: "1",
          ownerName: "Champion",
          teamName: "A",
          seasons: [line({ season: 2026, teamName: "A", espnTeamId: 1, place: "1st", standing: 3 })],
        }),
        entry({
          id: "2",
          ownerName: "Best record",
          teamName: "B",
          seasons: [line({ season: 2026, teamName: "B", espnTeamId: 2, place: "4th", standing: 1 })],
        }),
      ],
      query(),
    );
    expect(rows.map((row) => row.ownerName)).toEqual(["Best record", "Champion"]);
  });

  it("lists one result type on winners and every result on career", () => {
    const winners = careerRowsFor([cook, trevor], query({ tab: "winners", show: "champions" }));
    expect(winners.map((row) => row.ownerName)).toEqual(["Michael Cook"]);

    const career = careerRowsFor([cook, trevor], query({ show: "champions" }));
    expect(career.map((row) => row.ownerName)).toEqual(["Trevor Ferguson", "Michael Cook"]);
  });
});
