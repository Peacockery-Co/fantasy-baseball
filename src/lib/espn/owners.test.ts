import { describe, expect, it } from "vitest";
import { readOwnerIds, swidMatchesOwners } from "./owners";

describe("swidMatchesOwners", () => {
  const owners = ["{AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE}", "{11111111-2222-3333-4444-555555555555}"];

  it("matches a SWID with or without braces, ignoring case", () => {
    expect(swidMatchesOwners("{aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee}", owners)).toBe(true);
    expect(swidMatchesOwners("11111111-2222-3333-4444-555555555555", owners)).toBe(true);
  });

  it("rejects a different account and an empty owner list", () => {
    expect(swidMatchesOwners("{BBBBBBBB-BBBB-4BBB-8BBB-BBBBBBBBBBBB}", owners)).toBe(false);
    expect(swidMatchesOwners("{AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE}", [])).toBe(false);
    expect(readOwnerIds([" {ABC} ", 4, null, "  "])).toEqual(["{ABC}"]);
  });
});
