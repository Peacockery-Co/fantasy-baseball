import { afterEach, describe, expect, it } from "vitest";
import {
  commissionerPasswordMatches,
  commissionerSessionToken,
  readCommissionerSession,
} from "./session-token";

const originalKey = process.env.CREDENTIALS_ENCRYPTION_KEY;
const originalPassword = process.env.COMMISSIONER_PASSWORD;

describe("session tokens", () => {
  afterEach(() => {
    process.env.CREDENTIALS_ENCRYPTION_KEY = originalKey;
    process.env.COMMISSIONER_PASSWORD = originalPassword;
  });

  it("round-trips the commissioner session and rejects a tampered or expired cookie", () => {
    process.env.CREDENTIALS_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("hex");
    process.env.COMMISSIONER_PASSWORD = "league-night";
    const now = Date.UTC(2026, 5, 1);

    expect(commissionerPasswordMatches("league-night")).toBe(true);
    expect(commissionerPasswordMatches("nope")).toBe(false);

    const session = commissionerSessionToken(now);
    expect(readCommissionerSession(session, now)).toBe(true);
    expect(readCommissionerSession(`${session}x`, now)).toBe(false);
    expect(readCommissionerSession(session, now + 13 * 60 * 60 * 1000)).toBe(false);
  });
});
