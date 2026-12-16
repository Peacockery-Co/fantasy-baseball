import { describe, expect, it } from "vitest";
import { leagueAwards, seasonAwardsFor } from "./league-awards";

describe("league awards", () => {
  it("keeps every season award published on the league awards page", () => {
    expect(leagueAwards.map((award) => award.name)).toEqual([
      "The Babe Ruth Award",
      "The Roger Maris Award",
      "The Hank Aaron Award",
      "The Rickey Henderson Award",
      "The Ted Williams Award",
      "The Barry Bonds Award",
      "The Nolan Ryan Award",
      "The Tom Seaver Award",
      "The Cy Young Award",
      "The Mariano Rivera Award",
      "The Bob Gibson Award",
      "The Addie Joss Award",
    ]);
    expect(leagueAwards.map((award) => award.winners.length)).toEqual([13, 13, 13, 13, 13, 12, 13, 12, 14, 13, 13, 13]);
  });

  it("lists the Babe Ruth Award with its run-total history", () => {
    const [babe] = seasonAwardsFor({ award: "babe-ruth", order: "season", season: "all", manager: "all" });
    expect(babe).toMatchObject({ name: "The Babe Ruth Award", subtitle: "Highest Run Total", stat: "R" });
    expect(babe?.winners[0]).toMatchObject({ season: 2026, team: "Top Gunnar: Moniak", manager: "Michael Cook", mark: "1187" });
    expect(babe?.winners.at(-1)).toMatchObject({
      season: 2013,
      team: "Peanut & Cracker Jacks",
      manager: "Brian Kelley",
      mark: "1160",
    });
  });

  it("filters a season and keeps a tie when two teams share the win total", () => {
    const [cy] = seasonAwardsFor({ award: "cy-young", order: "season", season: "2016", manager: "all" });
    expect(cy?.winners).toEqual([
      expect.objectContaining({ team: "No Profarlactic for My Dickey", manager: "Aaron Kasten", mark: "131", tie: true }),
      expect.objectContaining({ team: "Upton Funk You Up", manager: "John Hammond", mark: "131", tie: true }),
    ]);

    const cook = seasonAwardsFor({ award: "all", order: "manager", season: "2026", manager: "Michael Cook" });
    expect(cook.map((award) => award.id)).toEqual(["babe-ruth", "roger-maris", "barry-bonds", "bob-gibson", "addie-joss"]);
  });
});
