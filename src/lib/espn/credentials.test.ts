import { describe, expect, it } from "vitest";
import { decryptCredentials, encodeKeyForTests, encryptCredentials } from "./credentials";
import { parseSyncInput } from "./sync-input";
import { buildLineupTransactionBody, executeEspnWrite } from "./writes";

describe("credential encryption", () => {
  it("round-trips espn_s2 and SWID and keeps the plaintext out of the ciphertext", () => {
    const key = Buffer.alloc(32, 7);
    const secret = {
      espnS2: "super-secret-s2-value-not-real",
      swid: "{AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE}",
    };
    const stored = encryptCredentials(secret, key);
    expect(stored).not.toContain(secret.espnS2);
    expect(stored).not.toContain(secret.swid);
    expect(decryptCredentials(stored, key)).toEqual(secret);
    expect(() => decryptCredentials(stored, Buffer.alloc(32, 9))).toThrow();
  });

  it("rejects keys that are not 32 bytes", () => {
    expect(() => encodeKeyForTests("short")).toThrow(/32/);
  });
});

describe("parseSyncInput", () => {
  it("accepts a public league without cookies", () => {
    expect(
      parseSyncInput({ leagueId: "4242", season: "2026", espnS2: "", swid: "  " }),
    ).toEqual({ ok: true, leagueId: 4242, season: 2026, credentials: null });
  });

  it("requires both cookies together and keeps the SWID braces", () => {
    const parsed = parseSyncInput({
      leagueId: "12",
      season: "2026",
      espnS2: "a".repeat(40),
      swid: "BBBBBBBB-BBBB-4BBB-8BBB-BBBBBBBBBBBB",
    });
    expect(parsed).toEqual({
      ok: true,
      leagueId: 12,
      season: 2026,
      credentials: {
        espnS2: "a".repeat(40),
        swid: "{BBBBBBBB-BBBB-4BBB-8BBB-BBBBBBBBBBBB}",
      },
    });
  });

  it("rejects a single cookie", () => {
    const parsed = parseSyncInput({
      leagueId: "12",
      season: "2026",
      espnS2: "a".repeat(40),
      swid: "",
    });
    expect(parsed.ok).toBe(false);
  });
});

describe("write boundary", () => {
  it("builds a lineup body and refuses to send it", () => {
    const body = buildLineupTransactionBody({
      teamId: 1,
      scoringPeriodId: 40,
      future: false,
      moves: [
        { playerId: 1001, type: "LINEUP", fromLineupSlotId: 16, toLineupSlotId: 0 },
      ],
    });
    expect(body).toEqual({
      isLeagueManager: false,
      teamId: 1,
      type: "ROSTER",
      scoringPeriodId: 40,
      executionType: "EXECUTE",
      items: [
        { playerId: 1001, type: "LINEUP", fromLineupSlotId: 16, toLineupSlotId: 0 },
      ],
    });
    expect(body).not.toHaveProperty("memberId");
    expect(() => executeEspnWrite()).toThrow(/disabled/i);
  });

  it("uses FUTURE_ROSTER for a later scoring period", () => {
    const body = buildLineupTransactionBody({
      teamId: 2,
      scoringPeriodId: 41,
      future: true,
      moves: [],
    });
    expect(body.type).toBe("FUTURE_ROSTER");
  });
});
