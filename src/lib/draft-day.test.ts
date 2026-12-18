import { describe, expect, it } from "vitest";
import { draftDays, draftLocation } from "./draft-day";

describe("draft day", () => {
  it("keeps every draft published on the draft day page", () => {
    expect(draftDays.map((draft) => draft.year)).toEqual([
      2013, 2014, 2015, 2016, 2017, 2018, 2019, 2021, 2022, 2023, 2024, 2025, 2026,
    ]);
    expect(draftDays.map((draft) => draft.photos.length)).toEqual([4, 14, 9, 13, 30, 12, 33, 12, 0, 1, 1, 10, 15]);
  });

  it("records the inaugural draft at Busch Stadium and the online lockout draft", () => {
    expect(draftDays[0]).toMatchObject({
      year: 2013,
      inaugural: true,
      venue: "Busch Stadium",
      place: "St. Louis, MO",
      date: "March 24, 2013",
    });
    expect(draftLocation(draftDays[0])).toBe("Busch Stadium, St. Louis, MO");
    expect(draftDays.find((draft) => draft.year === 2022)).toMatchObject({
      venue: "Held online due to lockout",
      place: null,
      date: "March 27, 2022",
      photos: [],
    });
  });
});
