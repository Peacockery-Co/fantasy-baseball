import { describe, expect, it } from "vitest";
import {
  careerLeaders,
  currentStandings,
  myTeamCard,
  topFinishers,
  weekMatchups,
  weekTitle,
  type BoardMatchupInput,
  type BoardTeamInput,
} from "./home-board";
import type { DirectoryEntry, DirectorySeasonLine } from "./team-directory";

function team(partial: Partial<BoardTeamInput> & Pick<BoardTeamInput, "espnTeamId" | "name" | "wins">): BoardTeamInput {
  return {
    abbrev: partial.name.slice(0, 3).toUpperCase(),
    ownerName: partial.name,
    losses: 4,
    ties: 0,
    percentage: partial.wins / (partial.wins + 4),
    pointsFor: 100,
    seasonPoints: 10,
    rankCalculatedFinal: null,
    ...partial,
  };
}

function line(partial: Partial<DirectorySeasonLine> & Pick<DirectorySeasonLine, "season" | "espnTeamId">): DirectorySeasonLine {
  return {
    teamName: `Team ${partial.espnTeamId}`,
    abbrev: "TM",
    record: "10-4",
    place: "1st",
    leagueId: "lg",
    playoffAppearance: false,
    regularSeasonTitle: false,
    leagueChampionship: false,
    standing: 1,
    ...partial,
  };
}

function entry(
  partial: Partial<DirectoryEntry> & Pick<DirectoryEntry, "id" | "ownerName">,
): DirectoryEntry {
  return {
    teamName: partial.ownerName,
    wins: 10,
    losses: 6,
    ties: 0,
    percentage: 0.625,
    points: 80,
    rank: 1,
    playoffAppearances: 1,
    regularSeasonTitles: 0,
    leagueChampionships: 0,
    seasons: [],
    ...partial,
  };
}

function matchup(partial: Partial<BoardMatchupInput> & Pick<BoardMatchupInput, "espnMatchupId">): BoardMatchupInput {
  return {
    winner: "UNDECIDED",
    playoffTierType: "NONE",
    homeTeamEspnId: 1,
    awayTeamEspnId: 2,
    homeTotalPoints: 0,
    awayTotalPoints: 0,
    homeCategoryWins: 0,
    awayCategoryWins: 0,
    ...partial,
  };
}

describe("currentStandings", () => {
  it("ranks head-to-head teams by wins", () => {
    const ranked = currentStandings(
      [team({ espnTeamId: 2, name: "Second", wins: 8 }), team({ espnTeamId: 1, name: "First", wins: 12 })],
      "H2H_CATEGORY",
      "lg",
    );
    expect(ranked.map((row) => row.name)).toEqual(["First", "Second"]);
    expect(ranked[0]).toMatchObject({ rank: 1, href: "/leagues/lg/teams/1", record: "12-4" });
  });

  it("follows final place once a season has a champion", () => {
    const ranked = currentStandings(
      [
        team({ espnTeamId: 1, name: "Wins", wins: 14, rankCalculatedFinal: 3 }),
        team({ espnTeamId: 2, name: "Champ", wins: 10, rankCalculatedFinal: 1 }),
      ],
      "H2H_CATEGORY",
      "lg",
    );
    expect(ranked.map((row) => [row.name, row.rank])).toEqual([
      ["Champ", 1],
      ["Wins", 3],
    ]);
  });
});

describe("weekMatchups", () => {
  const teams = [
    team({ espnTeamId: 1, name: "Harbor", wins: 8 }),
    team({ espnTeamId: 2, name: "Pier", wins: 6 }),
  ];

  it("uses category wins and marks the winner", () => {
    const [game] = weekMatchups(
      [matchup({ espnMatchupId: 4, winner: "HOME", homeCategoryWins: 7, awayCategoryWins: 5 })],
      teams,
      "H2H_CATEGORY",
      "lg",
    );
    expect(game.home).toMatchObject({ name: "Harbor", score: "7", won: true });
    expect(game.away).toMatchObject({ name: "Pier", score: "5", won: false });
  });

  it("uses point totals and hides an unplayed score", () => {
    const [game] = weekMatchups(
      [matchup({ espnMatchupId: 1, homeTotalPoints: 0, awayTotalPoints: 0 })],
      teams,
      "H2H_POINTS",
      "lg",
    );
    expect(game.home.score).toBe("—");
    expect(game.away?.score).toBe("—");
  });

  it("leaves a bye without an opponent", () => {
    const [game] = weekMatchups(
      [matchup({ espnMatchupId: 2, awayTeamEspnId: null, winner: "HOME", homeTotalPoints: 40 })],
      teams,
      "H2H_POINTS",
      "lg",
    );
    expect(game.away).toBeNull();
    expect(game.home.won).toBe(true);
  });
});

describe("weekTitle", () => {
  it("names a playoff slate separately from the regular week", () => {
    expect(weekTitle(4, [{ playoffTierType: "NONE" }])).toBe("Week 4");
    expect(weekTitle(23, [{ playoffTierType: "WINNERS_BRACKET" }])).toBe("Playoffs");
  });
});

describe("topFinishers", () => {
  it("uses the newest completed season instead of the current leaders", () => {
    const finishers = topFinishers(
      [
        entry({
          id: "1",
          ownerName: "Ada",
          seasons: [
            line({ season: 2026, espnTeamId: 1, place: "1st", standing: 1, record: "4-1", leagueChampionship: false }),
            line({
              season: 2025,
              espnTeamId: 1,
              place: "2nd",
              standing: 4,
              record: "12-4",
              leagueChampionship: false,
              teamName: "Ada 2025",
            }),
          ],
        }),
        entry({
          id: "2",
          ownerName: "Bea",
          seasons: [
            line({ season: 2026, espnTeamId: 2, place: "2nd", standing: 2, record: "3-2" }),
            line({
              season: 2025,
              espnTeamId: 2,
              place: "1st",
              standing: 2,
              record: "14-2",
              leagueChampionship: true,
              teamName: "Bea 2025",
            }),
          ],
        }),
      ],
      2026,
    );
    expect(finishers).toMatchObject({ season: 2025, kind: "final" });
    expect(finishers?.places.map((place) => place.teamName)).toEqual(["Bea 2025", "Ada 2025"]);
    expect(finishers?.places[0].label).toBe("Champion");
  });

  it("shows current leaders when no season has a final champion", () => {
    const finishers = topFinishers(
      [
        entry({
          id: "1",
          ownerName: "Ada",
          seasons: [line({ season: 2026, espnTeamId: 1, place: "2nd", standing: 2 })],
        }),
        entry({
          id: "2",
          ownerName: "Bea",
          seasons: [line({ season: 2026, espnTeamId: 2, place: "1st", standing: 1 })],
        }),
      ],
      2026,
    );
    expect(finishers?.kind).toBe("leaders");
    expect(finishers?.places.map((place) => place.ownerName)).toEqual(["Bea", "Ada"]);
    expect(finishers?.places[0].label).toBe("1st");
  });
});

describe("careerLeaders", () => {
  it("ranks by titles when any manager has one", () => {
    const leaders = careerLeaders(
      [
        entry({ id: "1", ownerName: "Ada", percentage: 0.7, leagueChampionships: 1, seasons: [line({ season: 2026, espnTeamId: 1 })] }),
        entry({ id: "2", ownerName: "Bea", percentage: 0.4, leagueChampionships: 3, seasons: [line({ season: 2026, espnTeamId: 2 })] }),
      ],
      2026,
    );
    expect(leaders.heading).toBe("Career titles");
    expect(leaders.rows.map((row) => row.ownerName)).toEqual(["Bea", "Ada"]);
    expect(leaders.rows[0].stat).toBe("3 titles");
  });
});

describe("myTeamCard", () => {
  const teams = currentStandings([team({ espnTeamId: 7, name: "Clan", wins: 9, ownerName: "Richard" })], "H2H_CATEGORY", "lg");

  it("asks a guest to sign in", () => {
    expect(myTeamCard({ manager: null, leagueEspnId: 42, teams })).toEqual({ state: "guest" });
  });

  it("uses the signed-in team in this league", () => {
    expect(myTeamCard({ manager: { espnLeagueId: 42, espnTeamId: 7 }, leagueEspnId: 42, teams })).toMatchObject({
      state: "ready",
      name: "Clan",
      ownerName: "Richard",
      href: "/me",
    });
  });

  it("reports a team that is not in the latest sync", () => {
    expect(myTeamCard({ manager: { espnLeagueId: 42, espnTeamId: 8 }, leagueEspnId: 42, teams }).state).toBe("missing");
  });
});
