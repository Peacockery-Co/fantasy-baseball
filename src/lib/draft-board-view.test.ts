import { describe, expect, it } from "vitest";
import {
  boardRows,
  boardStats,
  dealtFor,
  draftExplorer2026,
  pickMatches,
  resultCount,
  rosterFor,
  slotOwner,
  sortPicks,
  teamColor,
  tradeMatches,
  tradeNames,
} from "./draft-board-view";

const board = draftExplorer2026;

describe("2026 draft explorer", () => {
  it("keeps every pick in the slot owner's column", () => {
    expect(board.picks).toHaveLength(312);
    expect(board.trades).toHaveLength(23);
    for (const pick of board.picks) {
      expect(board.managers[pick.column]).toBe(slotOwner(pick));
    }
    const stats = boardStats(board);
    expect(stats).toMatchObject({ picks: 312, keepers: 60, keepersPerTeam: 5, traded: 49, trades: 23, teams: 12, rounds: 26 });
  });

  it("snakes even rounds back into round 1 columns", () => {
    const rows = boardRows(board);
    expect(rows[0]?.picks[0]).toMatchObject({ player: "Yordan Alvarez", manager: "Coleman", column: 0 });
    expect(rows[1]?.direction).toBe("back");
    expect(rows[1]?.picks[0]).toMatchObject({ player: "Freddy Peralta", manager: "Jacob", column: 0 });
    expect(rows[1]?.picks[11]).toMatchObject({ player: "Jarren Duran", manager: "Kasten" });
  });

  it("keeps the full route for a pick that moved more than once", () => {
    const ranger = board.picks.find((pick) => pick.player === "Ranger Suarez");
    expect(ranger?.path).toEqual(["Bill", "Michael", "Richard"]);
    expect(ranger && tradeNames(ranger, board.trades)).toEqual(["Woo", "Pick"]);
    expect(rosterFor(board, "Coleman").some((pick) => pick.player === "Yordan Alvarez")).toBe(true);
    expect(dealtFor(board, "Jacob").some((pick) => pick.player === "Yordan Alvarez")).toBe(true);
  });

  it("filters picks by team, keeper, trade, and name", () => {
    const keepers = board.picks.filter((pick) =>
      pickMatches(pick, { query: "moo", team: "Coleman", keepers: true, traded: false }),
    );
    expect(keepers.map((pick) => pick.player)).toEqual(["Mookie Betts"]);
    const traded = board.picks.filter((pick) =>
      pickMatches(pick, { query: "", team: "", keepers: false, traded: true }),
    );
    expect(traded).toHaveLength(49);
  });

  it("filters trades by team or by a player in the deal", () => {
    const named = board.trades.filter((trade) =>
      tradeMatches(trade, board.picks, { query: "yordan", team: "", keepers: false, traded: false }),
    );
    expect(named.map((trade) => trade.name)).toEqual(["Soderstrom"]);
    expect(resultCount("trades", true, 1, 312, named.length, board.trades.length)).toBe("1 of 23 trades");
    expect(resultCount("board", false, 0, 312, 23, 23)).toBe("312 picks");
    expect(resultCount("list", true, 60, 312, 23, 23)).toBe("60 of 312 picks");
  });

  it("sorts the pick list and gives every manager a distinct color", () => {
    const byRound = sortPicks(board.picks, "round", "desc");
    expect(byRound[0]).toMatchObject({ round: 26, pick: 312 });
    const byName = sortPicks(board.picks, "player", "asc");
    expect(byName[0]?.player.localeCompare(byName[1]?.player ?? "")).toBeLessThanOrEqual(0);
    const colors = board.managers.map((manager) => teamColor(manager, board.managers));
    expect(new Set(colors).size).toBe(board.managers.length);
  });
});
