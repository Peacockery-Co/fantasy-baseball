import { describe, expect, it } from "vitest";
import { draftTableFor } from "./draft-board";

describe("2026 draft board", () => {
  const board = draftTableFor(2026);

  it("keeps every round aligned to the round 1 managers", () => {
    expect(board?.managers).toEqual([
      "Jacob",
      "Brian",
      "Richard",
      "Bill",
      "Trevor",
      "Chris",
      "Coleman",
      "Tyler",
      "John",
      "James",
      "Michael",
      "Kasten",
    ]);
    expect(board?.rounds).toHaveLength(26);
    expect(board?.rounds.every((round) => round.length === board.managers.length)).toBe(true);
    expect(board?.rounds.flat().every((slot) => slot.player.trim().length > 0)).toBe(true);
  });

  it("marks keepers and managers who traded into a slot", () => {
    const slots = board?.rounds.flat() ?? [];
    expect(slots.filter((slot) => slot.keeper)).toHaveLength(60);
    expect(slots.filter((slot) => slot.pickedBy)).toHaveLength(49);
    expect(board?.rounds[0][0]).toEqual({
      player: "Yordan Alvarez",
      pickedBy: "Coleman",
      trade: "Soderstrom",
    });
    expect(board?.rounds[0][1]).toEqual({ player: "Ronald Acuna Jr.", keeper: true });
    expect(board?.rounds[22][3]).toEqual({
      player: "Ranger Suarez",
      keeper: true,
      pickedBy: "Richard",
      trade: "Woo",
    });
  });
});
