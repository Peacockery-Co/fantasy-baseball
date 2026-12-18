import { describe, expect, it } from "vitest";
import { teamNameAbbrev } from "./present";

describe("teamNameAbbrev", () => {
  it("abbreviates the ESPN team name, not the manager", () => {
    expect(teamNameAbbrev("Top Gunnar: Moniak")).toBe("TGM");
    expect(teamNameAbbrev("Hoernery for Bubic")).toBe("HB");
    expect(teamNameAbbrev("Wander's Middle School Allstars")).toBe("WMSA");
    expect(teamNameAbbrev("Pete Crow Armstrong Ferguson")).toBe("PCAF");
    expect(teamNameAbbrev("Pop That  Kikuchi")).toBe("PTK");
    expect(teamNameAbbrev("One Batter After Another")).toBe("OBAA");
    expect(teamNameAbbrev("$0 Footlongs")).toBe("$0F");
    expect(teamNameAbbrev("Woo-Turang Clan")).toBe("WTC");
    expect(teamNameAbbrev("Okamoto Boatin'")).toBe("OB");
    expect(teamNameAbbrev("ThePlaymakers11")).toBe("P11");
  });
});