import { describe, expect, it } from "vitest";
import { parsePendingTransactions, tradesForTeam } from "./pending";

const payload = {
  transactions: [
    {
      id: "trade-1",
      type: "TRADE_PROPOSAL",
      status: "PENDING",
      teamId: 1,
      proposedDate: 1_700_000_000_000,
      processDate: 1_700_086_400_000,
      items: [
        { type: "TRADE", playerId: 10, fromTeamId: 1, toTeamId: 2 },
        { type: "TRADE", playerId: 20, fromTeamId: 2, toTeamId: 1 },
      ],
    },
    {
      id: 99,
      type: "TRADE_PROPOSAL",
      status: "PENDING",
      teamId: 3,
      items: [{ type: "TRADE", playerId: 30, fromTeamId: 3, toTeamId: 4 }],
    },
    {
      id: "waiver-1",
      type: "WAIVER",
      status: "PENDING",
      items: [{ type: "ADD", playerId: 40, fromTeamId: 0, toTeamId: 1 }],
    },
    {
      id: "done",
      type: "TRADE_PROPOSAL",
      status: "EXECUTED",
      items: [{ type: "TRADE", playerId: 50, fromTeamId: 1, toTeamId: 2 }],
    },
  ],
};

describe("parsePendingTransactions", () => {
  it("keeps open trade proposals and drops waivers and finished trades", () => {
    const trades = parsePendingTransactions(payload);
    expect(trades.map((trade) => trade.transactionId)).toEqual(["trade-1", "99"]);
    expect(trades[0]).toMatchObject({
      status: "PENDING",
      proposingTeamId: 1,
      proposedAt: new Date(1_700_000_000_000).toISOString(),
      expiresAt: new Date(1_700_086_400_000).toISOString(),
    });
    expect(trades[0].items).toEqual([
      { playerId: 10, fromTeamId: 1, toTeamId: 2 },
      { playerId: 20, fromTeamId: 2, toTeamId: 1 },
    ]);
  });

  it("returns only proposals that involve the signed-in team", () => {
    const trades = tradesForTeam(parsePendingTransactions(payload), 1);
    expect(trades.map((trade) => trade.transactionId)).toEqual(["trade-1"]);
  });
});
