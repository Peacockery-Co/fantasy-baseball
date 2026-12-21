import { describe, expect, it } from "vitest";
import {
  fantasyPosition,
  goLiveChecklist,
  keeperPlacement,
  mergeImportedPlayers,
  parsePlayerCsv,
  playersFromMlb,
  slotsForOrder,
  tradeSlots,
} from "./draft-setup";

const ORDER = ["Jacob", "Brian", "Richard", "Bill"];

describe("draft setup slots", () => {
  it("snakes round 1 forward and round 2 back", () => {
    const slots = slotsForOrder(ORDER, 2);
    expect(slots).toHaveLength(8);
    expect(slots.map((slot) => [slot.overall, slot.round, slot.currentManager])).toEqual([
      [1, 1, "Jacob"],
      [2, 1, "Brian"],
      [3, 1, "Richard"],
      [4, 1, "Bill"],
      [5, 2, "Bill"],
      [6, 2, "Richard"],
      [7, 2, "Brian"],
      [8, 2, "Jacob"],
    ]);
    expect(slots.every((slot) => slot.originalManager === slot.currentManager)).toBe(true);
  });
});

describe("keeper placement", () => {
  const slots = slotsForOrder(ORDER, 2);

  it("uses the slot the manager currently owns in that round", () => {
    expect(keeperPlacement({ slots, manager: "Jacob", round: 1, keeperCount: 0, playerTaken: false })).toEqual({
      ok: true,
      overall: 1,
    });
    expect(keeperPlacement({ slots, manager: "Jacob", round: 2, keeperCount: 4, playerTaken: false })).toEqual({
      ok: true,
      overall: 8,
    });
  });

  it("blocks a keeper in a round the manager no longer owns", () => {
    const traded = slots.map((slot) => (slot.overall === 1 ? { ...slot, currentManager: "Brian" } : slot));
    const result = keeperPlacement({ slots: traded, manager: "Jacob", round: 1, keeperCount: 0, playerTaken: false });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/Jacob/);
  });

  it("blocks a sixth keeper and a player already selected", () => {
    expect(keeperPlacement({ slots, manager: "Jacob", round: 1, keeperCount: 5, playerTaken: false }).ok).toBe(false);
    expect(keeperPlacement({ slots, manager: "Jacob", round: 1, keeperCount: 0, playerTaken: true }).ok).toBe(false);
  });
});

describe("pick trades", () => {
  it("moves the current owner and names every team in the deal", () => {
    const slots = slotsForOrder(ORDER, 2);
    const result = tradeSlots({
      slots,
      name: "Soderstrom",
      moves: [
        { overall: 1, to: "Brian" },
        { overall: 2, to: "Jacob" },
      ],
      filled: new Set(),
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.slots.find((slot) => slot.overall === 1)?.currentManager).toBe("Brian");
    expect(result.slots.find((slot) => slot.overall === 2)?.currentManager).toBe("Jacob");
    expect(result.teams).toEqual(["Jacob", "Brian"]);
  });

  it("refuses a slot that already has a player", () => {
    const result = tradeSlots({
      slots: slotsForOrder(ORDER, 1),
      name: "Woo",
      moves: [{ overall: 1, to: "Brian" }],
      filled: new Set([1]),
    });
    expect(result.ok).toBe(false);
  });
});

describe("go live checklist", () => {
  it("is ready when the order, five keepers per team, and a player import are in place", () => {
    const ready = goLiveChecklist({
      managers: ORDER,
      rounds: 2,
      slotCount: 8,
      keepersByManager: { Jacob: 5, Brian: 5, Richard: 5, Bill: 5 },
      playersImported: true,
    });
    expect(ready.ready).toBe(true);
    expect(ready.checks.map((check) => check.ready)).toEqual([true, true, true]);
  });

  it("stays closed when a team is short a keeper", () => {
    const ready = goLiveChecklist({
      managers: ORDER,
      rounds: 2,
      slotCount: 8,
      keepersByManager: { Jacob: 5, Brian: 4, Richard: 5, Bill: 5 },
      playersImported: true,
    });
    expect(ready.ready).toBe(false);
    expect(ready.checks.find((check) => check.id === "keepers")?.ready).toBe(false);
  });
});

describe("player import", () => {
  it("imports pitchers as SP and outfielders as OF", () => {
    const players = playersFromMlb(
      [
        {
          id: 1,
          fullName: "Andrew Abbott",
          firstName: "Andrew",
          lastName: "Abbott",
          active: true,
          primaryPosition: { abbreviation: "P" },
          currentTeam: { id: 113 },
        },
        {
          id: 2,
          fullName: "Shohei Ohtani",
          firstName: "Shohei",
          lastName: "Ohtani",
          active: true,
          primaryPosition: { abbreviation: "TWP" },
          currentTeam: { id: 119 },
        },
        {
          id: 3,
          fullName: "Kyle Tucker",
          firstName: "Kyle",
          lastName: "Tucker",
          active: true,
          primaryPosition: { abbreviation: "RF" },
          currentTeam: { id: 117 },
        },
      ],
      [
        { id: 113, abbreviation: "CIN" },
        { id: 119, abbreviation: "LAD" },
        { id: 117, abbreviation: "HOU" },
      ],
    );
    expect(players.map((player) => [player.fullName, player.position, player.mlbTeam])).toEqual([
      ["Andrew Abbott", "SP", "CIN"],
      ["Shohei Ohtani", "DH", "LAD"],
      ["Kyle Tucker", "OF", "HOU"],
    ]);
    expect(fantasyPosition("SS")).toBe("SS");
  });

  it("reads a CSV of name, position, and team", () => {
    const parsed = parsePlayerCsv("name,position,team\nBryan Woo,SP,SEA\nBad Row,XX,NYY\n");
    expect(parsed.players).toEqual([
      { mlbId: null, firstName: "Bryan", lastName: "Woo", fullName: "Bryan Woo", position: "SP", mlbTeam: "SEA" },
    ]);
    expect(parsed.errors).toHaveLength(1);
  });

  it("keeps a commissioner's position edit when the same player is imported again", () => {
    const merged = mergeImportedPlayers(
      [{ mlbId: 1, fullName: "Andrew Abbott", position: "RP", mlbTeam: "CIN", manualEdit: true }],
      [{ mlbId: 1, firstName: "Andrew", lastName: "Abbott", fullName: "Andrew Abbott", position: "SP", mlbTeam: "CIN" }],
    );
    expect(merged[0]).toMatchObject({ position: "RP", mlbTeam: "CIN", manualEdit: true });
  });

  it("matches a CSV row to the same name after that player already has an MLB id", () => {
    const merged = mergeImportedPlayers(
      [{ mlbId: 1, fullName: "Andrew Abbott", position: "RP", mlbTeam: "CIN", manualEdit: true }],
      [{ mlbId: null, firstName: "Andrew", lastName: "Abbott", fullName: "Andrew Abbott", position: "SP", mlbTeam: "CIN" }],
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ mlbId: 1, position: "RP", mlbTeam: "CIN", manualEdit: true });
  });
});
