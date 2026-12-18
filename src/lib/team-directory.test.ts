import { describe, expect, it } from "vitest";
import { buildTeamDirectory, formatWinPercent, ordinal } from "./team-directory";

describe("formatWinPercent", () => {
  it("turns a 0–1 winning percentage into a two-decimal percent", () => {
    expect(formatWinPercent(0.6166)).toBe("61.66");
    expect(formatWinPercent(1)).toBe("100.00");
  });
});

describe("ordinal", () => {
  it("uses the usual English endings, including the teens", () => {
    expect(ordinal(1)).toBe("1st");
    expect(ordinal(2)).toBe("2nd");
    expect(ordinal(3)).toBe("3rd");
    expect(ordinal(11)).toBe("11th");
    expect(ordinal(22)).toBe("22nd");
  });
});

describe("buildTeamDirectory", () => {
  it("sums a franchise across seasons and keeps the newest name", () => {
    const entries = buildTeamDirectory([
      {
        leagueId: "old",
        season: 2025,
        scoringType: "H2H_CATEGORY",
        teams: [
          {
            espnTeamId: 1,
            name: "Old Name",
            abbrev: "OLD",
            ownerName: "Casey Holt",
            wins: 10,
            losses: 2,
            ties: 0,
            percentage: 10 / 12,
            pointsFor: 100,
            seasonPoints: 100,
            rankCalculatedFinal: null,
          },
          {
            espnTeamId: 2,
            name: "Other",
            abbrev: "OTH",
            ownerName: "Priya Shah",
            wins: 4,
            losses: 8,
            ties: 0,
            percentage: 4 / 12,
            pointsFor: 40,
            seasonPoints: 40,
            rankCalculatedFinal: null,
          },
        ],
      },
      {
        leagueId: "new",
        season: 2026,
        scoringType: "H2H_CATEGORY",
        teams: [
          {
            espnTeamId: 1,
            name: "Harbor Pilots",
            abbrev: "HBR",
            ownerName: "Casey Holt",
            wins: 8,
            losses: 4,
            ties: 0,
            percentage: 8 / 12,
            pointsFor: 80,
            seasonPoints: 80,
            rankCalculatedFinal: null,
          },
          {
            espnTeamId: 2,
            name: "Lantern Club",
            abbrev: "LNT",
            ownerName: "Priya Shah",
            wins: 12,
            losses: 0,
            ties: 0,
            percentage: 1,
            pointsFor: 140,
            seasonPoints: 140,
            rankCalculatedFinal: null,
          },
        ],
      },
    ]);

    expect(entries.map((entry) => entry.ownerName)).toEqual(["Casey Holt", "Priya Shah"]);
    const casey = entries[0];
    expect(casey.teamName).toBe("Harbor Pilots");
    expect(casey.wins).toBe(18);
    expect(casey.losses).toBe(6);
    expect(casey.percentage).toBeCloseTo(18 / 24);
    expect(casey.points).toBe(180);
    expect(casey.rank).toBe(2);
    expect(casey.regularSeasonTitles).toBeNull();
    expect(casey.playoffAppearances).toBeNull();
    expect(casey.leagueChampionships).toBeNull();
    expect(casey.seasons.map((season) => season.season)).toEqual([2026, 2025]);
    expect(casey.seasons[0]).toMatchObject({
      teamName: "Harbor Pilots",
      record: "8-4",
      place: "2nd",
      leagueId: "new",
      playoffAppearance: false,
      regularSeasonTitle: false,
      leagueChampionship: false,
    });
    expect(casey.seasons[1].record).toBe("10-2");
  });

  it("counts a top-four finish as a playoff appearance and separates the two titles", () => {
    const team = (espnTeamId: number, ownerName: string, seed: number, finish: number) => ({
      espnTeamId,
      name: ownerName,
      abbrev: ownerName.slice(0, 4).toUpperCase(),
      ownerName,
      wins: 10 - finish,
      losses: finish,
      ties: 0,
      percentage: 0.5,
      pointsFor: 100 - finish,
      seasonPoints: 100 - finish,
      rankCalculatedFinal: finish,
      playoffSeed: seed,
    });
    const entries = buildTeamDirectory([
      {
        leagueId: "league",
        season: 2024,
        scoringType: "H2H_CATEGORY",
        teams: [team(1, "Michael Cook", 1, 1), team(2, "John Hammond", 2, 4), team(3, "Trevor Ferguson", 8, 8)],
      },
      {
        leagueId: "earlier",
        season: 2013,
        scoringType: "H2H_CATEGORY",
        teams: [team(1, "Michael Cook", 1, 4), team(2, "John Hammond", 4, 1), team(3, "Trevor Ferguson", 0, 0)],
      },
    ]);

    const cook = entries.find((entry) => entry.ownerName === "Michael Cook");
    const hammond = entries.find((entry) => entry.ownerName === "John Hammond");
    const ferguson = entries.find((entry) => entry.ownerName === "Trevor Ferguson");

    expect(cook).toMatchObject({ playoffAppearances: 2, regularSeasonTitles: 2, leagueChampionships: 1 });
    expect(cook?.seasons[0]).toMatchObject({
      place: "1st",
      playoffAppearance: true,
      regularSeasonTitle: true,
      leagueChampionship: true,
    });
    expect(cook?.seasons[1]).toMatchObject({
      place: "4th",
      playoffAppearance: true,
      regularSeasonTitle: true,
      leagueChampionship: false,
    });
    expect(hammond).toMatchObject({ playoffAppearances: 2, regularSeasonTitles: 0, leagueChampionships: 1 });
    expect(ferguson).toMatchObject({ playoffAppearances: 0, regularSeasonTitles: 0, leagueChampionships: 0 });
    expect(ferguson?.seasons.find((season) => season.season === 2013)).toMatchObject({
      place: "—",
      playoffAppearance: false,
    });
  });
});
