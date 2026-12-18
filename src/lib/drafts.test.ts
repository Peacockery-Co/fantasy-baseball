import { describe, expect, it } from "vitest";
import { draftBoardHref, draftBoards, draftTabHref, latestDraftSeason, parseDraftQuery, parseDraftSeason } from "./drafts";

describe("draft query", () => {
  it("opens the draft board by default", () => {
    expect(parseDraftQuery({})).toBe("board");
    expect(parseDraftQuery({ tab: "board" })).toBe("board");
    expect(parseDraftQuery({ tab: "results" })).toBe("board");
    expect(parseDraftQuery({ tab: "day" })).toBe("day");
    expect(parseDraftQuery({ tab: "nope" })).toBe("board");
    expect(draftTabHref("board")).toBe("/drafts");
    expect(draftTabHref("day")).toBe("/drafts?tab=day");
  });

  it("defaults the board to the latest season", () => {
    expect(latestDraftSeason()).toBe(2026);
    expect(parseDraftSeason({})).toBe(2026);
    expect(parseDraftSeason({ season: "nope" })).toBe(2026);
    expect(parseDraftSeason({ season: "2014" })).toBe(2014);
    expect(draftBoardHref(2026)).toBe("/drafts");
    expect(draftBoardHref(2014)).toBe("/drafts?season=2014");
  });

  it("keeps a published board for every draft year, with a file from 2017 on", () => {
    expect(draftBoards.map((board) => board.season)).toEqual([
      2013, 2014, 2015, 2016, 2017, 2018, 2019, 2021, 2022, 2023, 2024, 2025, 2026,
    ]);
    expect(draftBoards.filter((board) => board.season >= 2017).every((board) => board.file)).toBe(true);
    expect(draftBoards.filter((board) => board.season < 2017).every((board) => !board.file)).toBe(true);
    expect(draftBoards.find((board) => board.season === 2017)?.note).toMatch(/official draft results/);
  });
});
