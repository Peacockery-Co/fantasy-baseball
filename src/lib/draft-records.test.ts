import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "./db";
import { draftExplorer2026 } from "./draft-board-view";
import { explorerFromDraft, originalSlotOwner, recordsFromExplorer } from "./draft-records";
import { loadDraftExplorer, seedDraft2026 } from "./draft-store";

const ORDER = draftExplorer2026.managers;

describe("snake slot owners", () => {
  it("gives round 1 to the listed order and snakes even rounds", () => {
    expect(originalSlotOwner(ORDER, 1, 1)).toBe("Jacob");
    expect(originalSlotOwner(ORDER, 12, 1)).toBe("Kasten");
    expect(originalSlotOwner(ORDER, 13, 2)).toBe("Kasten");
    expect(originalSlotOwner(ORDER, 24, 2)).toBe("Jacob");
    expect(originalSlotOwner(ORDER, 268, 23)).toBe("Bill");
  });
});

describe("explorer from draft records", () => {
  it("rebuilds the 2026 explorer, including a pick that moved twice", () => {
    const rebuilt = explorerFromDraft(recordsFromExplorer(draftExplorer2026));
    expect(rebuilt).toEqual(draftExplorer2026);

    const ranger = rebuilt.picks.find((pick) => pick.player === "Ranger Suarez");
    expect(ranger?.path).toEqual(["Bill", "Michael", "Richard"]);
    expect(ranger?.tradeIds).toEqual([9, 22]);
    expect(ranger?.manager).toBe("Richard");
    expect(rebuilt.picks[0]).toMatchObject({
      player: "Yordan Alvarez",
      manager: "Coleman",
      path: ["Jacob", "Coleman"],
      tradeIds: [0],
    });
  });
});

async function databaseReady(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

const ready = await databaseReady();

describe.skipIf(!ready)("2026 draft database", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("loads the same explorer the JSON board uses", async () => {
    await seedDraft2026();
    const loaded = await loadDraftExplorer(2026);
    expect(loaded).toEqual(draftExplorer2026);
  });
});
