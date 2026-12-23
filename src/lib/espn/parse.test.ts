import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { espnErrorMessage, mergeMatchupScores, parseLeagueResponse } from "./parse";

const fixtureDir = path.join(import.meta.dirname, "fixtures");

function load(name: string): unknown {
  return JSON.parse(readFileSync(path.join(fixtureDir, name), "utf8"));
}

describe("parseLeagueResponse", () => {
  it("parses an H2H category fixture into teams, roster slots, and category scores", () => {
    const league = parseLeagueResponse(load("h2h-category.json"));

    expect(league.name).toBe("Harbor Fixture");
    expect(league.espnLeagueId).toBe(4242);
    expect(league.season).toBe(2026);
    expect(league.scoringType).toBe("H2H_CATEGORY");
    expect(league.isPublic).toBe(false);
    expect(league.currentMatchupPeriod).toBe(3);
    expect(league.divisions.map((division) => division.name)).toEqual([
      "North Wharf",
      "South Pier",
    ]);
    expect(league.scoringItems.find((item) => item.statId === 47)?.isReverseItem).toBe(true);

    const pilots = league.teams[0];
    expect(pilots.name).toBe("Harbor Pilots");
    expect(pilots.ownerName).toBe("Casey Holt");
    expect(pilots.ownerIds).toEqual(["{AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE}"]);
    expect(pilots.logoUrl).toBe("https://g.espncdn.com/lm-static/flb/images/default_logos/1.svg");
    expect(pilots.divisionName).toBe("North Wharf");
    expect(pilots.wins).toBe(8);
    expect(pilots.losses).toBe(3);
    expect(pilots.ties).toBe(1);
    expect(pilots.streak).toBe("W3");
    expect(pilots.roster[0]).toMatchObject({
      fullName: "Jonah Hale",
      slotLabel: "C",
      positionLabel: "C",
      proTeamAbbrev: "ATL",
      lineupSlotId: 0,
    });
    expect(pilots.roster[0].seasonStats["5"]).toBe(18);
    expect(pilots.roster[0].seasonStats["20"]).toBe(48);
    expect(pilots.roster[1].fullName).toBe("Player 55");
    expect(pilots.roster[1].slotLabel).toBe("BE");
    expect(pilots.roster[1].positionLabel).toBe("RP");
    expect(pilots.roster[1].proTeamAbbrev).toBe("ATH");
    expect(pilots.roster[1].sortOrder).toBeGreaterThan(pilots.roster[0].sortOrder);

    const club = league.teams[1];
    expect(club.name).toBe("Lantern Club");
    expect(club.ownerName).toBe("Priya Shah");
    expect(club.ownerIds).toEqual(["{11111111-2222-3333-4444-555555555555}"]);
    expect(club.streak).toBe("L2");

    const matchup = league.matchups[0];
    expect(matchup.winner).toBe("HOME");
    expect(matchup.homeScoreByStat["20"]).toEqual({
      score: 32,
      result: "WIN",
      ineligible: false,
    });
    expect(matchup.awayScoreByStat["47"]).toMatchObject({ score: 4.5, result: "LOSS" });
    expect(matchup.homeCategoryWins).toBe(6);
    expect(matchup.awayCategoryLosses).toBe(6);
  });

  it("parses H2H points totals, daily points, and a bye", () => {
    const league = parseLeagueResponse(load("h2h-points.json"));

    expect(league.scoringType).toBe("H2H_POINTS");
    expect(league.teams[0].pointsFor).toBe(4100.5);
    expect(league.teams[0].ownerName).toBe("Owner");
    expect(league.teams[1].streak).toBe("—");

    const played = league.matchups[0];
    expect(played.homeTotalPoints).toBe(322);
    expect(played.awayTotalPoints).toBe(304);
    expect(played.winner).toBe("HOME");
    expect(played.playoffTierType).toBe("WINNERS_BRACKET");
    expect(played.homePointsByPeriod).toEqual({ "55": 52.5, "56": 32.5 });

    const bye = league.matchups[1];
    expect(bye.awayTeamEspnId).toBeNull();
    expect(bye.winner).toBe("UNDECIDED");
  });

  it("parses rotisserie season points and stat totals without a schedule", () => {
    const league = parseLeagueResponse(load("roto.json"));

    expect(league.scoringType).toBe("ROTO");
    expect(league.matchups).toEqual([]);
    expect(league.teams[0].seasonPoints).toBe(72.5);
    expect(league.teams[0].valuesByStat["20"]).toBe(110);
    expect(league.teams[0].rankCalculatedFinal).toBe(1);
    expect(league.teams[1].valuesByStat["47"]).toBe(4.8);
  });

  it("rejects a payload that has no teams", () => {
    expect(() => parseLeagueResponse({ settings: { name: "Empty" } })).toThrow(/teams/i);
  });
});

describe("espnErrorMessage", () => {
  it("maps a private-league fixture to a safe message and drops response text", () => {
    const body = load("auth-error.json");
    const message = espnErrorMessage(401, body);
    expect(message.toLowerCase()).toContain("private");
    expect(message).not.toContain("This league is not visible");
    expect(message).not.toContain("Private league");
  });

  it("does not echo cookie-like strings from an error body", () => {
    const message = espnErrorMessage(401, {
      messages: ["rejected espn_s2=super-secret-s2"],
    });
    expect(message).not.toContain("super-secret-s2");
  });

  it("maps not found", () => {
    expect(espnErrorMessage(404, { messages: ["Not Found"] }).toLowerCase()).toContain(
      "could not find",
    );
  });
});

describe("mergeMatchupScores", () => {
  it("copies scoreByStat from period responses onto the season schedule", () => {
    const base = load("h2h-category.json") as {
      schedule: { home: { cumulativeScore: Record<string, unknown> } }[];
    };
    delete base.schedule[0].home.cumulativeScore.scoreByStat;
    const period = load("h2h-category.json");

    const merged = mergeMatchupScores(base, [period]) as {
      schedule: {
        home: { cumulativeScore: { scoreByStat?: Record<string, { score: number }> } };
      }[];
    };

    expect(merged.schedule[0].home.cumulativeScore.scoreByStat?.["20"].score).toBe(32);
  });
});
