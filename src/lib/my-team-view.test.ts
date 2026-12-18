import { describe, expect, it } from "vitest";
import {
  battingCells,
  eligiblePositions,
  groupRoster,
  hitsAtBats,
  inningsPitched,
  lastMatchupView,
  lineupPeriodLabel,
  pitchingCells,
  playerMeta,
  rosterGroup,
  scheduleForTeam,
  standingPlace,
  waiverLabel,
  type RosterPlayer,
  type TeamMatchup,
} from "./my-team-view";

function player(partial: Partial<RosterPlayer> & Pick<RosterPlayer, "espnPlayerId" | "fullName" | "lineupSlotId">): RosterPlayer {
  return {
    slotLabel: "UTIL",
    positionLabel: "DH",
    proTeamAbbrev: "LAD",
    injuryStatus: "ACTIVE",
    eligibleSlots: [],
    seasonStats: {},
    sortOrder: partial.lineupSlotId,
    ...partial,
  };
}

function matchup(partial: Partial<TeamMatchup> & Pick<TeamMatchup, "matchupPeriodId">): TeamMatchup {
  return {
    winner: "UNDECIDED",
    homeTeamEspnId: 1,
    awayTeamEspnId: 2,
    homeTotalPoints: 0,
    awayTotalPoints: 0,
    homeCategoryWins: 0,
    homeCategoryLosses: 0,
    homeCategoryTies: 0,
    awayCategoryWins: 0,
    awayCategoryLosses: 0,
    awayCategoryTies: 0,
    ...partial,
  };
}

describe("roster groups", () => {
  it("keeps hitters, pitchers, and injured hitters in ESPN's groups", () => {
    const rows = [
      player({ espnPlayerId: 1, fullName: "Will Smith", lineupSlotId: 0, sortOrder: 1 }),
      player({ espnPlayerId: 2, fullName: "Pitcher", lineupSlotId: 14, positionLabel: "SP", sortOrder: 2 }),
      player({
        espnPlayerId: 3,
        fullName: "Ceddanne Rafaela",
        lineupSlotId: 17,
        positionLabel: "OF",
        seasonStats: { "0": 541, "1": 154 },
        sortOrder: 3,
      }),
      player({
        espnPlayerId: 4,
        fullName: "Bench arm",
        lineupSlotId: 16,
        positionLabel: "RP",
        seasonStats: { "34": 70, "47": 3.2 },
        sortOrder: 4,
      }),
    ];
    const groups = groupRoster(rows);
    expect(groups.batters.map((row) => row.fullName)).toEqual(["Will Smith", "Ceddanne Rafaela"]);
    expect(groups.pitchers.map((row) => row.fullName)).toEqual(["Pitcher", "Bench arm"]);
    expect(rosterGroup(rows[2])).toBe("batters");
  });
});

describe("season stat lines", () => {
  it("formats the batting line ESPN shows on My Team", () => {
    const stats = { "0": 235, "1": 61, "5": 10, "9": 0.426, "10": 34, "17": 0.355, "20": 35, "21": 34, "23": 0 };
    expect(hitsAtBats(stats)).toBe("61/235");
    expect(battingCells(stats)).toEqual(["61/235", "35", "10", "34", "34", "0", ".355", ".426"]);
  });

  it("turns outs into innings", () => {
    expect(inningsPitched({ "34": 7 })).toBe("2.1");
    expect(inningsPitched({})).toBe("—");
    expect(pitchingCells({ "34": 180, "37": 50, "41": 1.1, "45": 20, "47": 3, "48": 60, "53": 8, "57": 0 })).toEqual([
      "60.0",
      "50",
      "20",
      "—",
      "60",
      "8",
      "0",
      "3.00",
      "1.10",
    ]);
  });
});

describe("player meta", () => {
  it("lists the club and eligible spots, plus an injury when one is stored", () => {
    expect(eligiblePositions([1, 7, 11], "1B")).toBe("1B, DH");
    expect(
      playerMeta(
        player({
          espnPlayerId: 1,
          fullName: "Pete Alonso",
          lineupSlotId: 1,
          proTeamAbbrev: "BAL",
          eligibleSlots: [1, 11],
          positionLabel: "1B",
        }),
      ),
    ).toBe("BAL 1B, DH");
    expect(
      playerMeta(
        player({
          espnPlayerId: 2,
          fullName: "Hurt",
          lineupSlotId: 5,
          injuryStatus: "OUT",
          eligibleSlots: [5],
          positionLabel: "OF",
        }),
      ),
    ).toBe("LAD OF · OUT");
  });
});

describe("last matchup", () => {
  const teams = [
    { espnTeamId: 1, name: "Woo-Turang Clan", abbrev: "WTC" },
    { espnTeamId: 2, name: "Golden Stowers, No May Flowers", abbrev: "GS" },
  ];

  it("uses the latest decided matchup and lists the opponent first", () => {
    const view = lastMatchupView({
      teamId: 1,
      leagueId: "lg",
      scoringType: "H2H_CATEGORY",
      teams,
      matchups: [
        matchup({
          matchupPeriodId: 1,
          winner: "HOME",
          homeCategoryWins: 6,
          homeCategoryLosses: 4,
          awayCategoryWins: 4,
          awayCategoryLosses: 6,
        }),
        matchup({
          matchupPeriodId: 22,
          winner: "HOME",
          homeCategoryWins: 10,
          homeCategoryLosses: 2,
          awayCategoryWins: 2,
          awayCategoryLosses: 10,
        }),
        matchup({ matchupPeriodId: 23, winner: "UNDECIDED" }),
      ],
    });
    expect(view?.period).toBe(22);
    expect(view?.sides.map((side) => [side.name, side.score, side.won, side.href])).toEqual([
      ["Golden Stowers, No May Flowers", "2-10-0", false, "/leagues/lg/teams/2"],
      ["Woo-Turang Clan", "10-2-0", true, null],
    ]);
  });
});

describe("schedule and standing", () => {
  it("labels each week from this team's side of the score", () => {
    const rows = scheduleForTeam({
      teamId: 1,
      leagueId: "lg",
      scoringType: "H2H_POINTS",
      teams: [
        { espnTeamId: 1, name: "Clan", abbrev: "C" },
        { espnTeamId: 2, name: "Stowers", abbrev: "S" },
      ],
      matchups: [
        matchup({ matchupPeriodId: 2, winner: "AWAY", homeTotalPoints: 400, awayTotalPoints: 510 }),
        matchup({ matchupPeriodId: 1, winner: "HOME", homeTotalPoints: 600.2, awayTotalPoints: 500 }),
      ],
    });
    expect(rows.map((row) => [row.period, row.opponentName, row.result, row.score])).toEqual([
      [1, "Stowers", "Win", "600.2"],
      [2, "Stowers", "Loss", "400.0"],
    ]);
  });

  it("uses the final place when ESPN stored one", () => {
    const teams = [
      { espnTeamId: 1, wins: 10, percentage: 0.5, pointsFor: 1, seasonPoints: 1, rankCalculatedFinal: 1 },
      { espnTeamId: 2, wins: 12, percentage: 0.6, pointsFor: 2, seasonPoints: 2, rankCalculatedFinal: 3 },
    ];
    expect(standingPlace(teams, 1, "H2H_CATEGORY")).toBe(1);
    expect(
      standingPlace(
        teams.map((team) => ({ ...team, rankCalculatedFinal: null })),
        2,
        "H2H_CATEGORY",
      ),
    ).toBe(1);
  });

  it("names the waiver slot and the lineup period", () => {
    expect(waiverLabel(12, 12)).toBe("Waiver order (12 of 12)");
    expect(waiverLabel(null, 12)).toBeNull();
    expect(
      lineupPeriodLabel({ currentMatchupPeriod: 26, matchupPeriodCount: 26, currentPeriodDecided: true }),
    ).toBe("Offseason");
    expect(
      lineupPeriodLabel({ currentMatchupPeriod: 4, matchupPeriodCount: 26, currentPeriodDecided: false }),
    ).toBe("Week 4");
  });
});
