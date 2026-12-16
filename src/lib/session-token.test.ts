import { afterEach, describe, expect, it } from "vitest";
import {
  commissionerPasswordMatches,
  commissionerSessionToken,
  managerSessionToken,
  readCommissionerSession,
  readManagerSession,
} from "./session-token";

const originalKey = process.env.CREDENTIALS_ENCRYPTION_KEY;
const originalPassword = process.env.COMMISSIONER_PASSWORD;

describe("session tokens", () => {
  afterEach(() => {
    process.env.CREDENTIALS_ENCRYPTION_KEY = originalKey;
    process.env.COMMISSIONER_PASSWORD = originalPassword;
  });

  it("round-trips a manager and commissioner session and rejects a tampered cookie", () => {
    process.env.CREDENTIALS_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("hex");
    process.env.COMMISSIONER_PASSWORD = "league-night";
    const now = Date.UTC(2026, 5, 1);

    expect(commissionerPasswordMatches("league-night")).toBe(true);
    expect(commissionerPasswordMatches("nope")).toBe(false);

    const manager = managerSessionToken("mgr_123", now);
    expect(readManagerSession(manager, now)).toBe("mgr_123");
    expect(readManagerSession(`${manager}x`, now)).toBeNull();
    expect(readCommissionerSession(commissionerSessionToken(now), now)).toBe(true);
    expect(readManagerSession(manager, now + 31 * 24 * 60 * 60 * 1000)).toBeNull();
  });
});
