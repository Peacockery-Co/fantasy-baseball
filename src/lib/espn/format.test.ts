import { describe, expect, it } from "vitest";
import { formatStatValue, rankTeams, statLabel } from "./format";
import type { ParsedTeam } from "./types";

function team(partial: Partial<ParsedTeam> & Pick<ParsedTeam, "espnTeamId" | "name">): ParsedTeam {
  return {
    abbrev: "T",
    ownerName: "Owner",
    ownerIds: [],
    logoUrl: null,
    divisionId: null,
    divisionName: null,
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    percentage: 0,
    gamesBack: 0,
    streak: "—",
    playoffSeed: null,
    waiverRank: null,
    rankCalculatedFinal: null,
    seasonPoints: 0,
    valuesByStat: {},
    roster: [],
    ...partial,
  };
}

describe("formatStatValue", () => {
  it("formats rate stats and counting stats the way a box score does", () => {
    expect(formatStatValue(2, 0.26179245)).toBe(".262");
    expect(formatStatValue(47, 3.14159)).toBe("3.14");
    expect(formatStatValue(41, 1.237)).toBe("1.24");
    expect(formatStatValue(20, 48)).toBe("48");
    expect(formatStatValue(20, 10.5)).toBe("10.5");
  });

  it("labels the standard 5x5 categories", () => {
    expect(statLabel(20)).toBe("R");
    expect(statLabel(5)).toBe("HR");
    expect(statLabel(47)).toBe("ERA");
    expect(statLabel(41)).toBe("WHIP");
    expect(statLabel(48)).toBe("K");
  });
});

describe("rankTeams", () => {
  it("ranks head-to-head by wins, then points", () => {
    const ranked = rankTeams(
      [
        team({ espnTeamId: 1, name: "A", wins: 5, pointsFor: 10 }),
        team({ espnTeamId: 2, name: "B", wins: 8, pointsFor: 1 }),
        team({ espnTeamId: 3, name: "C", wins: 5, pointsFor: 20 }),
      ],
      "H2H_CATEGORY",
    );
    expect(ranked.map((entry) => entry.espnTeamId)).toEqual([2, 3, 1]);
  });

  it("ranks rotisserie by season points", () => {
    const ranked = rankTeams(
      [
        team({ espnTeamId: 1, name: "A", seasonPoints: 40, wins: 10 }),
        team({ espnTeamId: 2, name: "B", seasonPoints: 70, wins: 1 }),
      ],
      "ROTO",
    );
    expect(ranked.map((entry) => entry.espnTeamId)).toEqual([2, 1]);
  });
});
