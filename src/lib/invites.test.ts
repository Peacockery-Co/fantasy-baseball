import { describe, expect, it } from "vitest";
import { INVITE_TTL_MS, createInviteToken, hashInviteToken } from "./invites";

describe("invite tokens", () => {
  it("expires in 7 days and stores only a hash of the token", () => {
    const now = Date.UTC(2026, 5, 1);
    const issued = createInviteToken(now);
    expect(issued.expiresAt.getTime() - now).toBe(INVITE_TTL_MS);
    expect(issued.tokenHash).toBe(hashInviteToken(issued.token));
    expect(issued.tokenHash).not.toContain(issued.token);
    expect(hashInviteToken(issued.token)).not.toBe(hashInviteToken(`${issued.token}x`));
  });
});
