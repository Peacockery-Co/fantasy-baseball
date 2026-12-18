import { describe, expect, it } from "vitest";
import { isShadedRow } from "./row-band";

describe("isShadedRow", () => {
  it("shades every other row when the table is a single season", () => {
    expect(isShadedRow(0, 2025, 1)).toBe(false);
    expect(isShadedRow(1, 2025, 1)).toBe(true);
    expect(isShadedRow(2, 2025, 1)).toBe(false);
  });

  it("shades odd seasons together when several years share the table", () => {
    expect(isShadedRow(0, 2025, 3)).toBe(true);
    expect(isShadedRow(4, 2025, 3)).toBe(true);
    expect(isShadedRow(1, 2024, 3)).toBe(false);
    expect(isShadedRow(0, 2023, 3)).toBe(true);
    expect(isShadedRow(0, 2026, 4)).toBe(false);
  });
});
