import { describe, expect, it } from "vitest";
import {
  defaultEspnTeamLogoUrl,
  espnLogoNeedsCredentials,
  sanitizeTeamLogoUrl,
  teamLogoSrc,
} from "./team-logo";

describe("sanitizeTeamLogoUrl", () => {
  it("keeps ESPN and custom https logos", () => {
    expect(sanitizeTeamLogoUrl("https://g.espncdn.com/lm-static/flb/images/default_logos/1.svg")).toBe(
      "https://g.espncdn.com/lm-static/flb/images/default_logos/1.svg",
    );
    expect(
      sanitizeTeamLogoUrl("https://mystique-api.fantasy.espn.com/apis/v1/domains/lm/images/abc"),
    ).toContain("mystique-api.fantasy.espn.com");
  });

  it("rejects unsafe or empty values", () => {
    expect(sanitizeTeamLogoUrl("")).toBeNull();
    expect(sanitizeTeamLogoUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeTeamLogoUrl("http://127.0.0.1/logo.png")).toBeNull();
    expect(sanitizeTeamLogoUrl("https://192.168.0.12/logo.png")).toBeNull();
  });
});

describe("espnLogoNeedsCredentials", () => {
  it("sends cookies only to ESPN hosts", () => {
    expect(espnLogoNeedsCredentials("https://mystique-api.fantasy.espn.com/apis/v1/domains/lm/images/abc")).toBe(
      true,
    );
    expect(espnLogoNeedsCredentials("https://g.espncdn.com/logo.svg")).toBe(true);
    expect(espnLogoNeedsCredentials("https://example.com/logo.png")).toBe(false);
  });
});

describe("team logo helpers", () => {
  it("builds a default ESPN logo and a local proxy path", () => {
    expect(defaultEspnTeamLogoUrl(3)).toBe(
      "https://g.espncdn.com/lm-static/flb/images/default_logos/3.svg",
    );
    expect(teamLogoSrc("league-1", 4)).toBe("/api/leagues/league-1/teams/4/logo");
  });
});
