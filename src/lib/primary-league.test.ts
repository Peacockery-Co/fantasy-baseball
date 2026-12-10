import { describe, expect, it } from "vitest";
import { directorySeasons } from "./primary-league";

describe("directorySeasons", () => {
  it("keeps standings on the newest season after older seasons are synced later", () => {
    const chosen = directorySeasons([
      { id: "old", espnLeagueId: 18245, season: 2013, dataSource: "espn" },
      { id: "current", espnLeagueId: 18245, season: 2026, dataSource: "espn" },
      { id: "sample", espnLeagueId: 9000001, season: 2026, dataSource: "sample" },
    ]);

    expect(chosen?.current.id).toBe("current");
    expect(chosen?.seasons.map((season) => season.season)).toEqual([2013, 2026]);
  });

  it("uses sample data only when nothing else is stored", () => {
    const chosen = directorySeasons([
      { id: "pier", espnLeagueId: 9000002, season: 2026, dataSource: "sample" },
      { id: "harbor", espnLeagueId: 9000001, season: 2026, dataSource: "sample" },
    ]);

    expect(chosen?.current.id).toBe("pier");
    expect(chosen?.seasons).toHaveLength(1);
  });
});
