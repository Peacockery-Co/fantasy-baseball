import { describe, expect, it } from "vitest";
import { collectAcceptedTrades, parseAcceptedTrades, parseActivityTrades, parseDraftPicks, parsePlayerNames } from "./trades";

const payload = {
  transactions: [
    {
      id: "trade-1",
      type: "TRADE_ACCEPT",
      status: "EXECUTED",
      teamId: 13,
      processDate: 1750854479829,
      scoringPeriodId: 100,
      items: [
        { type: "TRADE", playerId: 11, fromTeamId: 4, toTeamId: 13 },
        { type: "TRADE", playerId: 12, fromTeamId: 4, toTeamId: 13 },
        { type: "TRADE", playerId: 21, fromTeamId: 13, toTeamId: 4 },
      ],
    },
    {
      id: "empty-1",
      type: "TRADE_ACCEPT",
      status: "EXECUTED",
      teamId: 2,
      processDate: 1750000000000,
      items: [],
    },
    {
      id: "pending",
      type: "TRADE_ACCEPT",
      status: "PENDING",
      items: [{ type: "TRADE", playerId: 1, fromTeamId: 1, toTeamId: 2 }],
    },
    { id: "waiver", type: "WAIVER", status: "EXECUTED", items: [] },
  ],
};

describe("parseAcceptedTrades", () => {
  it("keeps executed trades and groups players by direction", () => {
    const trades = parseAcceptedTrades(payload, 2025);
    expect(trades.map((trade) => trade.id)).toEqual(["trade-1", "empty-1"]);
    expect(trades[0]).toMatchObject({
      season: 2025,
      playersListed: true,
      moves: [
        { fromTeamId: 4, toTeamId: 13, playerIds: [11, 12] },
        { fromTeamId: 13, toTeamId: 4, playerIds: [21] },
      ],
    });
    expect(trades[1]).toMatchObject({ playersListed: false, teamId: 2, moves: [] });
  });

  it("reads a leagueHistory array wrapper", () => {
    expect(parseAcceptedTrades([payload], 2025)).toHaveLength(2);
  });
});

describe("parseActivityTrades", () => {
  it("groups each activity topic into the players each team sent", () => {
    const trades = parseActivityTrades(
      {
        topics: [
          {
            id: "topic-1",
            date: 1784603281335,
            messages: [
              { messageTypeId: 244, from: 10, to: 14, targetId: 32685 },
              { messageTypeId: 244, from: 10, to: 14, targetId: 42584 },
              { messageTypeId: 244, from: 14, to: 10, targetId: 4424862 },
              { messageTypeId: 178, from: 1, to: 2, targetId: 9 },
            ],
          },
        ],
      },
      2026,
    );
    expect(trades).toEqual([
      expect.objectContaining({
        id: "topic-1",
        season: 2026,
        playersListed: true,
        moves: [
          { fromTeamId: 10, toTeamId: 14, playerIds: [32685, 42584] },
          { fromTeamId: 14, toTeamId: 10, playerIds: [4424862] },
        ],
      }),
    ]);
  });
});

describe("parseDraftPicks", () => {
  it("labels a drafted player by round and slot", () => {
    const slots = parseDraftPicks({
      draftDetail: {
        picks: [
          { playerId: 32685, roundId: 4, roundPickNumber: 9, overallPickNumber: 45 },
          { playerId: 0, roundId: 1, roundPickNumber: 1 },
          { playerId: 1, roundId: 2, roundPickNumber: 12 },
        ],
      },
    });
    expect(slots.get(32685)).toBe("4.09");
    expect(slots.get(1)).toBe("2.12");
    expect(slots.has(0)).toBe(false);
  });
});

describe("parsePlayerNames", () => {
  it("reads full names from the player info view", () => {
    expect(
      parsePlayerNames({
        players: [
          { id: 32685, player: { id: 32685, fullName: "Max Fried" } },
          { id: 1, player: { fullName: "  " } },
        ],
      }),
    ).toEqual([[32685, "Max Fried"]]);
  });
});

describe("collectAcceptedTrades", () => {
  it("dedupes a trade that ESPN repeats and skips a failed period", async () => {
    const result = await collectAcceptedTrades({
      season: 2025,
      periods: 2,
      fetchPeriod: async (scoringPeriodId) => {
        if (scoringPeriodId === 1) throw new Error("ESPN returned status 500.");
        return payload;
      },
    });
    expect(result.failed).toBe(1);
    expect(result.trades.map((trade) => trade.id)).toEqual(["trade-1", "empty-1"]);
  });

  it("stops when ESPN rejects the cookies", async () => {
    const error = Object.assign(new Error("private"), { status: 401 });
    await expect(
      collectAcceptedTrades({
        season: 2025,
        periods: 3,
        fetchPeriod: async () => {
          throw error;
        },
      }),
    ).rejects.toBe(error);
  });
});
