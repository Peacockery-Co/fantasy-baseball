import { describe, expect, it } from "vitest";
import { seasonsToStore } from "./seasons";

describe("seasonsToStore", () => {
  it("keeps the current season and every earlier season ESPN lists", () => {
    expect(
      seasonsToStore({
        seasonId: 2026,
        status: { previousSeasons: [2025, 2015, 2024, 2026] },
      }),
    ).toEqual([2026, 2025, 2024, 2015]);
  });

  it("keeps seasons already stored when ESPN omits them", () => {
    expect(
      seasonsToStore({ seasonId: 2026, status: { previousSeasons: [2025] } }, [2019]),
    ).toEqual([2026, 2025, 2019]);
  });

  it("uses the fetched season when ESPN lists no history", () => {
    expect(seasonsToStore({ seasonId: 2026, status: {} })).toEqual([2026]);
  });

  it("ignores values that are not season years", () => {
    expect(
      seasonsToStore({
        seasonId: 2026,
        status: { previousSeasons: ["nope", 1990, 2025.5, 2024] },
      }),
    ).toEqual([2026, 2024]);
  });
});
