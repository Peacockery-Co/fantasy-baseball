import { describe, expect, it } from "vitest";
import { playerHeadshotUrl } from "./player-headshot";

describe("playerHeadshotUrl", () => {
  it("builds a sized ESPN CDN URL from the stored player id", () => {
    expect(playerHeadshotUrl(38309)).toBe(
      "https://a.espncdn.com/combiner/i?img=/i/headshots/mlb/players/full/38309.png&w=120&h=87",
    );
  });

  it("skips ids that cannot belong to an ESPN athlete", () => {
    expect(playerHeadshotUrl(0)).toBeNull();
    expect(playerHeadshotUrl(-16001)).toBeNull();
    expect(playerHeadshotUrl(12.5)).toBeNull();
  });
});
