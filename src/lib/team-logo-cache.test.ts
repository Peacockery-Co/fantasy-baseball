import { describe, expect, it } from "vitest";
import { readCachedTeamLogo, writeCachedTeamLogo } from "./team-logo-cache";

describe("team logo cache", () => {
  it("returns a stored logo for the same league, team, and source URL", () => {
    const body = Buffer.from("logo-bytes");
    writeCachedTeamLogo("league-1", 4, "https://example.com/owls.png", {
      body,
      contentType: "image/webp",
    });

    expect(readCachedTeamLogo("league-1", 4, "https://example.com/owls.png")).toEqual({
      body,
      contentType: "image/webp",
    });
  });

  it("misses when the source URL changes", () => {
    writeCachedTeamLogo("league-1", 5, "https://example.com/old.png", {
      body: Buffer.from("old"),
      contentType: "image/webp",
    });

    expect(readCachedTeamLogo("league-1", 5, "https://example.com/new.png")).toBeNull();
  });
});
