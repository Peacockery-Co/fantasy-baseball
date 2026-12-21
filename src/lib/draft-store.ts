import { prisma } from "./db";
import { draftExplorerFor } from "./draft-board";
import { draftExplorer2026, stickerName, type DraftExplorer } from "./draft-board-view";
import { explorerFromDraft, originalSlotOwner, recordsFromExplorer, type DraftRecords } from "./draft-records";

/** 2026 board names linked to ESPN team ids. First-name matching misses Bill and Kasten. */
export const DRAFT_ESPN_TEAM_IDS: Record<string, number> = {
  Jacob: 8,
  Brian: 12,
  Richard: 1,
  Bill: 7,
  Trevor: 3,
  Chris: 11,
  Coleman: 10,
  Tyler: 13,
  John: 2,
  James: 5,
  Michael: 4,
  Kasten: 14,
};

export async function seedDraft2026(): Promise<void> {
  const records = recordsFromExplorer(draftExplorer2026);
  const existing = await prisma.draft.findUnique({ where: { season: 2026 }, select: { id: true } });
  if (existing) {
    await prisma.draft.delete({ where: { id: existing.id } });
  }

  await prisma.$transaction(async (tx) => {
    const managers = new Map<string, string>();
    for (const name of records.managers) {
      const saved = await tx.draftManager.upsert({
        where: { name },
        create: { name, espnTeamId: DRAFT_ESPN_TEAM_IDS[name] ?? null },
        update: { espnTeamId: DRAFT_ESPN_TEAM_IDS[name] ?? null },
      });
      managers.set(name, saved.id);
    }

    const draft = await tx.draft.create({
      data: {
        season: 2026,
        status: "complete",
        rounds: 26,
        teams: records.managers.length,
        version: 1,
      },
    });

    await tx.draftOrder.createMany({
      data: records.managers.map((name, index) => ({
        draftId: draft.id,
        position: index + 1,
        managerId: managers.get(name)!,
      })),
    });

    const slotIds = new Map<number, string>();
    for (const slot of records.slots) {
      const originalName = originalSlotOwner(records.managers, slot.overall, slot.round);
      const created = await tx.draftSlot.create({
        data: {
          draftId: draft.id,
          round: slot.round,
          pickInRound: slot.pickInRound,
          overall: slot.overall,
          originalManagerId: managers.get(originalName)!,
          currentManagerId: managers.get(slot.currentManager)!,
        },
      });
      slotIds.set(slot.overall, created.id);

      const names = stickerName(slot.player);
      const existingPlayer = await tx.player.findFirst({
        where: { fullName: slot.player, mlbId: null },
        select: { id: true },
      });
      const player = existingPlayer
        ? await tx.player.update({
            where: { id: existingPlayer.id },
            data: { position: slot.pos, mlbTeam: slot.mlb },
          })
        : await tx.player.create({
            data: {
              firstName: names.first,
              lastName: names.last,
              fullName: slot.player,
              position: slot.pos,
              mlbTeam: slot.mlb,
              active: true,
            },
          });

      await tx.selection.create({
        data: {
          draftId: draft.id,
          slotId: created.id,
          playerId: player.id,
          isKeeper: slot.keeper,
          position: slot.pos,
          mlbTeam: slot.mlb,
        },
      });
    }

    for (const trade of records.trades) {
      const created = await tx.pickTrade.create({
        data: {
          draftId: draft.id,
          boardId: trade.id,
          name: trade.name,
          teams: [...trade.teams],
        },
      });
      await tx.pickTradeMove.createMany({
        data: trade.moves.map((move, index) => ({
          tradeId: created.id,
          slotId: slotIds.get(move.pick)!,
          sortOrder: index,
          fromManagerId: managers.get(move.from)!,
          toManagerId: managers.get(move.to)!,
        })),
      });
    }

    await tx.draftEvent.create({
      data: {
        draftId: draft.id,
        type: "seed",
        payload: { season: 2026, source: "draft-board-2026.json" },
        actor: "system",
      },
    });
  }, { timeout: 20000 });
}

export async function loadBoardExplorer(season: number): Promise<DraftExplorer | undefined> {
  try {
    const stored = await loadDraftExplorer(season);
    if (stored) return stored;
  } catch {
    // The published JSON board stays available if the draft tables are missing.
  }
  return draftExplorerFor(season);
}

export async function loadDraftExplorer(season: number): Promise<DraftExplorer | undefined> {
  const draft = await prisma.draft.findUnique({
    where: { season },
    include: {
      order: { orderBy: { position: "asc" }, include: { manager: true } },
      slots: {
        orderBy: { overall: "asc" },
        include: {
          originalManager: true,
          currentManager: true,
          selection: { include: { player: true } },
        },
      },
      trades: {
        orderBy: { boardId: "asc" },
        include: {
          moves: {
            orderBy: { sortOrder: "asc" },
            include: { slot: true, fromManager: true, toManager: true },
          },
        },
      },
    },
  });
  if (!draft) return undefined;

  const records: DraftRecords = {
    season: draft.season,
    managers: draft.order.map((row) => row.manager.name),
    slots: draft.slots.flatMap((slot) => {
      const player = slot.selection?.player;
      if (!player) return [];
      return [
        {
          overall: slot.overall,
          round: slot.round,
          pickInRound: slot.pickInRound,
          originalManager: slot.originalManager.name,
          currentManager: slot.currentManager.name,
          player: player.fullName,
          pos: (slot.selection?.position ?? player.position) as DraftRecords["slots"][number]["pos"],
          mlb: slot.selection?.mlbTeam ?? player.mlbTeam,
          keeper: slot.selection?.isKeeper ?? false,
        },
      ];
    }),
    trades: draft.trades.map((trade) => ({
      id: trade.boardId,
      name: trade.name,
      teams: Array.isArray(trade.teams) ? trade.teams.filter((name): name is string => typeof name === "string") : [],
      moves: trade.moves.map((move) => ({
        from: move.fromManager.name,
        to: move.toManager.name,
        pick: move.slot.overall,
      })),
    })),
  };

  return explorerFromDraft(records);
}
