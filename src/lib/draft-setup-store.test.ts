import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "./db";
import {
  createSetupDraft,
  editDraftPlayer,
  goLiveDraft,
  importDraftPlayers,
  placeKeeper,
  recordPickTrade,
  setDraftOrder,
  setDraftScribe,
} from "./draft-setup-store";

const SEASON = 2099;

async function databaseReady(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

const ready = await databaseReady();

describe.skipIf(!ready)("draft setup store", () => {
  afterAll(async () => {
    await prisma.draft.deleteMany({ where: { season: SEASON } });
    await prisma.player.deleteMany({
      where: { fullName: { startsWith: "Setup " } },
    });
    await prisma.player.deleteMany({ where: { fullName: "Setup Abbott" } });
    await prisma.draftManager.deleteMany({ where: { name: { in: ["Ada", "Bea"] } } });
    await prisma.$disconnect();
  });

  it("creates snake slots, protects traded and filled picks, and goes live when the checklist passes", async () => {
    await prisma.draft.deleteMany({ where: { season: SEASON } });
    const created = await createSetupDraft({ season: SEASON, order: ["Ada", "Bea"], rounds: 5 });
    expect(created.status).toBe("setup");
    expect(created.slots.map((slot) => [slot.overall, slot.currentManager, slot.player])).toEqual([
      [1, "Ada", null],
      [2, "Bea", null],
      [3, "Bea", null],
      [4, "Ada", null],
      [5, "Ada", null],
      [6, "Bea", null],
      [7, "Bea", null],
      [8, "Ada", null],
      [9, "Ada", null],
      [10, "Bea", null],
    ]);

    const roster = ["Ada", "Bea"].flatMap((name, team) =>
      [1, 2, 3, 4, 5].map((round) => ({
        mlbId: 9000 + team * 10 + round,
        firstName: "Setup",
        lastName: `${name}${round}`,
        fullName: `Setup ${name} ${round}`,
        position: "SP" as const,
        mlbTeam: "NYY",
      })),
    );
    await importDraftPlayers(SEASON, [
      ...roster,
      { mlbId: 9100, firstName: "Setup", lastName: "Abbott", fullName: "Setup Abbott", position: "SP", mlbTeam: "CIN" },
    ]);
    await editDraftPlayer({ mlbId: 9100, position: "RP", mlbTeam: "CIN" });
    await importDraftPlayers(SEASON, [
      { mlbId: 9100, firstName: "Setup", lastName: "Abbott", fullName: "Setup Abbott", position: "SP", mlbTeam: "CIN" },
    ]);
    expect(await prisma.player.findUnique({ where: { mlbId: 9100 } })).toMatchObject({
      position: "RP",
      manualEdit: true,
    });
    await importDraftPlayers(SEASON, [
      { mlbId: null, firstName: "Setup", lastName: "Abbott", fullName: "Setup Abbott", position: "SP", mlbTeam: "CIN" },
    ]);
    expect(await prisma.player.count({ where: { fullName: "Setup Abbott" } })).toBe(1);
    expect(await prisma.player.findUnique({ where: { mlbId: 9100 } })).toMatchObject({
      position: "RP",
      manualEdit: true,
    });

    const traded = await recordPickTrade({ season: SEASON, name: "Ace", moves: [{ overall: 1, to: "Bea" }] });
    expect(traded.ok).toBe(true);
    const blocked = await placeKeeper({ season: SEASON, manager: "Ada", round: 1, player: "Setup Ada 1" });
    expect(blocked.ok).toBe(false);

    const returned = await recordPickTrade({ season: SEASON, name: "Ace back", moves: [{ overall: 1, to: "Ada" }] });
    expect(returned.ok).toBe(true);

    for (const round of [1, 2, 3, 4, 5]) {
      expect(await placeKeeper({ season: SEASON, manager: "Ada", round, player: `Setup Ada ${round}` })).toMatchObject({
        ok: true,
      });
      expect(await placeKeeper({ season: SEASON, manager: "Bea", round, player: `Setup Bea ${round}` })).toMatchObject({
        ok: true,
      });
    }

    const reorder = await setDraftOrder(SEASON, ["Bea", "Ada"]);
    expect(reorder.ok).toBe(false);

    const filledTrade = await recordPickTrade({ season: SEASON, name: "Late", moves: [{ overall: 2, to: "Ada" }] });
    expect(filledTrade.ok).toBe(false);

    const live = await goLiveDraft(SEASON);
    expect(live.ok).toBe(true);
    if (live.ok) expect(live.status).toBe("live");
    expect((await setDraftOrder(SEASON, ["Bea", "Ada"])).ok).toBe(false);
    expect(await setDraftScribe(SEASON, "missing-manager", true)).toEqual({
      ok: false,
      error: "Scribes can be assigned only while the draft is in setup.",
    });

    const version = await prisma.draft.findUnique({ where: { season: SEASON }, select: { version: true, status: true } });
    expect(version).toMatchObject({ status: "live" });
    expect(version && version.version).toBeGreaterThan(1);
    const events = await prisma.draftEvent.count({ where: { draft: { season: SEASON } } });
    expect(events).toBeGreaterThan(3);
  });
});
