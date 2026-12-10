import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { syncLeagueHistory } from "./sync-league-history";

const fixture = JSON.parse(
  readFileSync(path.join(import.meta.dirname, "espn/fixtures/h2h-category.json"), "utf8"),
) as { status: Record<string, unknown> };

function league(season: number, previous: number[] = []) {
  return {
    ...fixture,
    seasonId: season,
    status: { ...fixture.status, previousSeasons: previous },
  };
}

describe("syncLeagueHistory", () => {
  it("saves every season and continues when an older season fails", async () => {
    const fetchLeague = vi.fn(async (season: number) => {
      if (season === 2015) {
        throw new Error("ESPN could not find that baseball league for the season you entered.");
      }
      return league(season, season === 2026 ? [2025, 2015] : []);
    });
    const persist = vi.fn(async (parsed: { season: number }) => ({ id: `id-${parsed.season}` }));

    const result = await syncLeagueHistory({
      anchorSeason: 2026,
      storedSeasons: [2018],
      fetchLeague,
      persist,
    });

    expect(fetchLeague.mock.calls.map((call) => call[0])).toEqual([2026, 2025, 2018, 2015]);
    expect(result.saved.map((row) => row.season)).toEqual([2026, 2025, 2018]);
    expect(result.saved[0]).toEqual({ season: 2026, id: "id-2026" });
    expect(result.missed).toEqual([
      {
        season: 2015,
        message: "ESPN could not find that baseball league for the season you entered.",
      },
    ]);
  });

  it("saves nothing when the current season cannot be read", async () => {
    const persist = vi.fn();
    await expect(
      syncLeagueHistory({
        anchorSeason: 2026,
        fetchLeague: async () => {
          throw new Error("ESPN could not be reached.");
        },
        persist,
      }),
    ).rejects.toThrow(/could not be reached/);
    expect(persist).not.toHaveBeenCalled();
  });
});
