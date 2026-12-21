import type { DraftPosition } from "./draft-board-view";
import { prisma } from "./db";
import {
  goLiveChecklist,
  keeperPlacement,
  mergeImportedPlayers,
  slotsForOrder,
  tradeSlots,
  type ImportedPlayer,
  type LiveCheck,
  type StoredPlayer,
} from "./draft-setup";

export type SetupSlotView = {
  id: string;
  overall: number;
  round: number;
  pickInRound: number;
  originalManager: string;
  currentManager: string;
  player: string | null;
  keeper: boolean;
};

export type SetupDraftView = {
  season: number;
  status: string;
  rounds: number;
  version: number;
  managers: string[];
  slots: SetupSlotView[];
  trades: { id: number; name: string; summary: string }[];
  keepersByManager: Record<string, number>;
  playersImported: boolean;
  checks: LiveCheck[];
  ready: boolean;
  scribes: { managerId: string; email: string; ownerName: string | null }[];
};

type Result<T> = { ok: true } & T | { ok: false; error: string };

const draftInclude = {
  order: { orderBy: { position: "asc" as const }, include: { manager: true } },
  slots: {
    orderBy: { overall: "asc" as const },
    include: {
      originalManager: true,
      currentManager: true,
      selection: { include: { player: true } },
    },
  },
  trades: { orderBy: { boardId: "asc" as const }, include: { moves: { include: { slot: true, fromManager: true, toManager: true } } } },
  roles: { include: { manager: true } },
  events: { where: { type: "players_imported" }, select: { id: true } },
} as const;

export async function previousDraftOrder(season: number): Promise<string[]> {
  const previous = await prisma.draft.findFirst({
    where: { season: { lt: season } },
    orderBy: { season: "desc" },
    include: { order: { orderBy: { position: "asc" }, include: { manager: true } } },
  });
  return previous?.order.map((row) => row.manager.name) ?? [];
}

export async function loadSetupDraft(season: number): Promise<SetupDraftView | null> {
  const draft = await prisma.draft.findUnique({ where: { season }, include: draftInclude });
  if (!draft) return null;
  return viewFromDraft(draft);
}

export async function createSetupDraft(input: {
  season: number;
  order: readonly string[];
  rounds?: number;
}): Promise<SetupDraftView> {
  const rounds = input.rounds ?? 26;
  const order = [...input.order];
  if (order.length < 2) throw new Error("A draft needs at least two managers.");
  if (new Set(order).size !== order.length) throw new Error("Each manager can appear once in the order.");

  const existing = await prisma.draft.findUnique({ where: { season: input.season }, select: { id: true } });
  if (existing) throw new Error(`${input.season} already has a draft.`);

  await prisma.$transaction(async (tx) => {
    const managers = await ensureManagers(tx, order);
    const draft = await tx.draft.create({
      data: { season: input.season, status: "setup", rounds, teams: order.length, version: 1 },
    });
    await writeOrderAndSlots(tx, draft.id, order, rounds, managers);
    await tx.draftEvent.create({
      data: {
        draftId: draft.id,
        type: "created",
        actor: "commissioner",
        payload: { season: input.season, order },
      },
    });
  }, { timeout: 20000 });

  const loaded = await loadSetupDraft(input.season);
  if (!loaded) throw new Error(`Could not read the ${input.season} draft.`);
  return loaded;
}

export async function setDraftOrder(season: number, order: readonly string[]): Promise<Result<{ draft: SetupDraftView }>> {
  if (new Set(order).size !== order.length) return { ok: false, error: "Each manager can appear once in the order." };
  return mutate(season, async (tx, draft) => {
    if (draft.status !== "setup") return { ok: false, error: "The draft order can change only while the draft is in setup." };
    const picks = await tx.selection.count({ where: { draftId: draft.id } });
    if (picks > 0) return { ok: false, error: "Clear keepers before changing the draft order." };
    await tx.pickTrade.deleteMany({ where: { draftId: draft.id } });
    await tx.draftSlot.deleteMany({ where: { draftId: draft.id } });
    await tx.draftOrder.deleteMany({ where: { draftId: draft.id } });
    const managers = await ensureManagers(tx, order);
    await writeOrderAndSlots(tx, draft.id, [...order], draft.rounds, managers);
    await tx.draft.update({ where: { id: draft.id }, data: { teams: order.length } });
    await log(tx, draft.id, "order", { order: [...order] });
    return { ok: true as const };
  });
}

export async function placeKeeper(input: {
  season: number;
  manager: string;
  round: number;
  player: string;
}): Promise<Result<{ draft: SetupDraftView }>> {
  return mutate(input.season, async (tx, draft) => {
    if (draft.status !== "setup") return { ok: false, error: "Keepers can be set only while the draft is in setup." };
    const slots = await slotRecords(tx, draft.id);
    const keeperCount = slots.filter((slot) => slot.keeper && slot.currentManager === input.manager).length;
    const player = await tx.player.findFirst({
      where: { fullName: { equals: input.player.trim(), mode: "insensitive" } },
    });
    if (!player) return { ok: false, error: "That player is not in the imported list." };
    const taken = await tx.selection.findFirst({ where: { draftId: draft.id, playerId: player.id }, select: { id: true } });
    const placement = keeperPlacement({
      slots,
      manager: input.manager,
      round: input.round,
      keeperCount,
      playerTaken: Boolean(taken),
    });
    if (!placement.ok) return placement;
    const slot = await tx.draftSlot.findUnique({
      where: { draftId_overall: { draftId: draft.id, overall: placement.overall } },
    });
    if (!slot) return { ok: false, error: "That pick could not be found." };
    await tx.selection.create({
      data: {
        draftId: draft.id,
        slotId: slot.id,
        playerId: player.id,
        isKeeper: true,
        position: player.position,
        mlbTeam: player.mlbTeam,
      },
    });
    await log(tx, draft.id, "keeper", { manager: input.manager, round: input.round, player: player.fullName });
    return { ok: true as const };
  });
}

export async function clearKeeper(season: number, overall: number): Promise<Result<{ draft: SetupDraftView }>> {
  return mutate(season, async (tx, draft) => {
    if (draft.status !== "setup") return { ok: false, error: "Keepers can be cleared only while the draft is in setup." };
    const slot = await tx.draftSlot.findUnique({
      where: { draftId_overall: { draftId: draft.id, overall } },
      include: { selection: true },
    });
    if (!slot?.selection?.isKeeper) return { ok: false, error: "That pick is not a keeper." };
    await tx.selection.delete({ where: { id: slot.selection.id } });
    await log(tx, draft.id, "keeper_cleared", { overall });
    return { ok: true as const };
  });
}

export async function recordPickTrade(input: {
  season: number;
  name: string;
  moves: readonly { overall: number; to: string }[];
}): Promise<Result<{ slots: SetupSlotView[] }>> {
  const changed = await mutate(input.season, async (tx, draft) => {
    if (draft.status !== "setup" && draft.status !== "live" && draft.status !== "paused") {
      return { ok: false as const, error: "Pick trades can be recorded while the draft is in setup, live, or paused." };
    }
    if (draft.status !== "setup") {
      return { ok: false as const, error: "Record draft-day trades from the entry console." };
    }
    const order = await tx.draftOrder.findMany({ where: { draftId: draft.id }, include: { manager: true } });
    const names = new Set(order.map((row) => row.manager.name));
    if (input.moves.some((move) => !names.has(move.to))) {
      return { ok: false as const, error: "Choose a manager from this draft." };
    }
    const slots = await slotRecords(tx, draft.id);
    const filled = new Set(slots.filter((slot) => slot.player).map((slot) => slot.overall));
    const traded = tradeSlots({ slots, name: input.name, moves: input.moves, filled });
    if (!traded.ok) return traded;
    const managers = await ensureManagers(tx, traded.slots.flatMap((slot) => [slot.currentManager]));
    for (const slot of traded.slots) {
      const before = slots.find((item) => item.overall === slot.overall);
      if (!before || before.currentManager === slot.currentManager) continue;
      await tx.draftSlot.update({
        where: { draftId_overall: { draftId: draft.id, overall: slot.overall } },
        data: { currentManagerId: managers.get(slot.currentManager) },
      });
    }
    const last = await tx.pickTrade.findFirst({
      where: { draftId: draft.id },
      orderBy: { boardId: "desc" },
      select: { boardId: true },
    });
    const trade = await tx.pickTrade.create({
      data: {
        draftId: draft.id,
        boardId: (last?.boardId ?? -1) + 1,
        name: input.name.trim(),
        teams: traded.teams,
      },
    });
    const slotIds = await tx.draftSlot.findMany({
      where: { draftId: draft.id, overall: { in: input.moves.map((move) => move.overall) } },
      select: { id: true, overall: true },
    });
    await tx.pickTradeMove.createMany({
      data: input.moves.map((move, index) => {
        const before = slots.find((slot) => slot.overall === move.overall);
        return {
          tradeId: trade.id,
          slotId: slotIds.find((slot) => slot.overall === move.overall)!.id,
          sortOrder: index,
          fromManagerId: managers.get(before!.currentManager)!,
          toManagerId: managers.get(move.to)!,
        };
      }),
    });
    await log(tx, draft.id, "trade", { name: input.name.trim(), moves: input.moves });
    return { ok: true as const };
  });
  if (!changed.ok) return changed;
  return { ok: true, slots: changed.draft.slots };
}

export async function importDraftPlayers(season: number, incoming: readonly ImportedPlayer[]): Promise<number> {
  const existing = await prisma.player.findMany({
    select: { id: true, mlbId: true, fullName: true, position: true, mlbTeam: true, manualEdit: true },
  });
  const merged = mergeImportedPlayers(existing, incoming);
  await prisma.$transaction(async (tx) => {
    const rows = await tx.player.findMany({
      select: { id: true, mlbId: true, fullName: true },
    });
    const byMlb = new Map(rows.filter((row) => row.mlbId != null).map((row) => [row.mlbId as number, row]));
    const byName = new Map<string, { id: string; mlbId: number | null; fullName: string }[]>();
    for (const row of rows) {
      const list = byName.get(row.fullName) ?? [];
      list.push(row);
      byName.set(row.fullName, list);
    }
    for (const [index, player] of merged.entries()) {
      const source = incoming[index];
      const current = matchStoredPlayer(player, byMlb, byName);
      const data = {
        firstName: source.firstName,
        lastName: source.lastName,
        fullName: source.fullName,
        mlbId: player.mlbId,
        position: player.position,
        mlbTeam: player.mlbTeam,
        manualEdit: player.manualEdit,
        active: true,
      };
      if (current) {
        await tx.player.update({ where: { id: current.id }, data });
        if (current.mlbId != null) byMlb.delete(current.mlbId);
        if (player.mlbId != null) byMlb.set(player.mlbId, { id: current.id, mlbId: player.mlbId, fullName: player.fullName });
        const named = (byName.get(current.fullName) ?? []).filter((row) => row.id !== current.id);
        named.push({ id: current.id, mlbId: player.mlbId, fullName: player.fullName });
        byName.set(current.fullName, named);
        continue;
      }
      const created = await tx.player.create({ data, select: { id: true, mlbId: true, fullName: true } });
      if (created.mlbId != null) byMlb.set(created.mlbId, created);
      const named = byName.get(created.fullName) ?? [];
      named.push(created);
      byName.set(created.fullName, named);
    }
    const draft = await tx.draft.findUnique({ where: { season }, select: { id: true } });
    if (draft) {
      await tx.draft.update({ where: { id: draft.id }, data: { version: { increment: 1 } } });
      await log(tx, draft.id, "players_imported", { count: incoming.length });
    }
  }, { timeout: 120000 });
  return incoming.length;
}

export async function editDraftPlayer(input: {
  id?: string;
  mlbId?: number | null;
  fullName?: string;
  season?: number;
  position: DraftPosition;
  mlbTeam: string | null;
}): Promise<void> {
  const player = input.id
    ? await prisma.player.findUnique({ where: { id: input.id } })
    : input.mlbId != null
      ? await prisma.player.findUnique({ where: { mlbId: input.mlbId } })
      : await prisma.player.findFirst({ where: { fullName: input.fullName ?? "" } });
  if (!player) throw new Error("That player is not in the list.");
  await prisma.player.update({
    where: { id: player.id },
    data: {
      position: input.position,
      mlbTeam: input.mlbTeam?.trim() ? input.mlbTeam.trim().toUpperCase() : null,
      manualEdit: true,
    },
  });
  if (input.season == null) return;
  const draft = await prisma.draft.findUnique({ where: { season: input.season }, select: { id: true } });
  if (!draft) return;
  await prisma.draft.update({ where: { id: draft.id }, data: { version: { increment: 1 } } });
  await prisma.draftEvent.create({
    data: {
      draftId: draft.id,
      type: "player_edited",
      actor: "commissioner",
      payload: { playerId: player.id, position: input.position, mlbTeam: input.mlbTeam },
    },
  });
}

export async function goLiveDraft(season: number): Promise<Result<{ status: string }>> {
  const result = await mutate(season, async (tx, draft) => {
    if (draft.status !== "setup") return { ok: false as const, error: "Only a draft in setup can go live." };
    const loaded = await tx.draft.findUnique({ where: { id: draft.id }, include: draftInclude });
    if (!loaded) return { ok: false as const, error: "The draft could not be read." };
    const current = viewFromDraft(loaded);
    if (!current.ready) return { ok: false as const, error: "Finish the checklist before going live." };
    await tx.draft.update({ where: { id: draft.id }, data: { status: "live" } });
    await log(tx, draft.id, "live", { season });
    return { ok: true as const };
  });
  if (!result.ok) return result;
  return { ok: true, status: result.draft.status };
}

export async function setDraftScribe(season: number, managerId: string, granted: boolean): Promise<Result<{ draft: SetupDraftView }>> {
  return mutate(season, async (tx, draft) => {
    if (draft.status !== "setup") return { ok: false, error: "Scribes can be assigned only while the draft is in setup." };
    const manager = await tx.manager.findUnique({ where: { id: managerId }, select: { id: true } });
    if (!manager) return { ok: false, error: "That person has not signed in yet." };
    if (granted) {
      await tx.draftRole.upsert({
        where: { draftId_managerId: { draftId: draft.id, managerId } },
        create: { draftId: draft.id, managerId, role: "scribe" },
        update: { role: "scribe" },
      });
    } else {
      await tx.draftRole.deleteMany({ where: { draftId: draft.id, managerId } });
    }
    await log(tx, draft.id, granted ? "scribe_granted" : "scribe_removed", { managerId });
    return { ok: true as const };
  });
}

export async function searchSetupPlayers(query: string): Promise<{ id: string; fullName: string; position: string; mlbTeam: string | null; manualEdit: boolean }[]> {
  const needle = query.trim();
  return prisma.player.findMany({
    where: needle ? { fullName: { contains: needle, mode: "insensitive" } } : undefined,
    orderBy: { fullName: "asc" },
    take: needle ? 40 : 20,
    select: { id: true, fullName: true, position: true, mlbTeam: true, manualEdit: true },
  });
}

async function mutate(
  season: number,
  change: (
    tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
    draft: { id: string; status: string; rounds: number },
  ) => Promise<{ ok: true } | { ok: false; error: string }>,
): Promise<Result<{ draft: SetupDraftView }>> {
  const outcome = await prisma.$transaction(async (tx) => {
    const draft = await tx.draft.findUnique({ where: { season }, select: { id: true, status: true, rounds: true } });
    if (!draft) return { ok: false as const, error: `No ${season} draft yet.` };
    const result = await change(tx, draft);
    if (!result.ok) return result;
    await tx.draft.update({ where: { id: draft.id }, data: { version: { increment: 1 } } });
    return { ok: true as const };
  }, { timeout: 20000 });
  if (!outcome.ok) return outcome;
  const draft = await loadSetupDraft(season);
  if (!draft) return { ok: false, error: "The draft could not be read." };
  return { ok: true, draft };
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

async function ensureManagers(tx: Tx, names: readonly string[]): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const name of names) {
    if (ids.has(name)) continue;
    const saved = await tx.draftManager.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    ids.set(name, saved.id);
  }
  return ids;
}

async function writeOrderAndSlots(tx: Tx, draftId: string, order: string[], rounds: number, managers: Map<string, string>) {
  await tx.draftOrder.createMany({
    data: order.map((name, index) => ({ draftId, position: index + 1, managerId: managers.get(name)! })),
  });
  const slots = slotsForOrder(order, rounds);
  await tx.draftSlot.createMany({
    data: slots.map((slot) => ({
      draftId,
      round: slot.round,
      pickInRound: slot.pickInRound,
      overall: slot.overall,
      originalManagerId: managers.get(slot.originalManager)!,
      currentManagerId: managers.get(slot.currentManager)!,
    })),
  });
}

async function slotRecords(tx: Tx, draftId: string) {
  const rows = await tx.draftSlot.findMany({
    where: { draftId },
    orderBy: { overall: "asc" },
    include: { originalManager: true, currentManager: true, selection: { select: { isKeeper: true, player: { select: { fullName: true } } } } },
  });
  return rows.map((slot) => ({
    overall: slot.overall,
    round: slot.round,
    pickInRound: slot.pickInRound,
    originalManager: slot.originalManager.name,
    currentManager: slot.currentManager.name,
    player: slot.selection?.player.fullName ?? null,
    keeper: slot.selection?.isKeeper ?? false,
  }));
}

function matchStoredPlayer(
  player: StoredPlayer,
  byMlb: Map<number, { id: string; mlbId: number | null; fullName: string }>,
  byName: Map<string, { id: string; mlbId: number | null; fullName: string }[]>,
) {
  if (player.mlbId != null) {
    const matched = byMlb.get(player.mlbId);
    if (matched) return matched;
  }
  const named = byName.get(player.fullName) ?? [];
  if (player.mlbId == null && named.length === 1) return named[0];
  return named.find((row) => row.mlbId == null);
}

async function log(tx: Tx, draftId: string, type: string, payload: object) {
  await tx.draftEvent.create({
    data: { draftId, type, payload, actor: "commissioner" },
  });
}

function viewFromDraft(draft: {
  season: number;
  status: string;
  rounds: number;
  version: number;
  order: { manager: { name: string } }[];
  slots: {
    id: string;
    overall: number;
    round: number;
    pickInRound: number;
    originalManager: { name: string };
    currentManager: { name: string };
    selection: { isKeeper: boolean; player: { fullName: string } } | null;
  }[];
  trades: { boardId: number; name: string; moves: { slot: { overall: number }; fromManager: { name: string }; toManager: { name: string } }[] }[];
  roles: { managerId: string; role: string; manager: { email: string; espnTeamId: number } }[];
  events: { id: string }[];
}): SetupDraftView {
  const managers = draft.order.map((row) => row.manager.name);
  const keepersByManager: Record<string, number> = {};
  for (const name of managers) keepersByManager[name] = 0;
  const slots: SetupSlotView[] = draft.slots.map((slot) => {
    const keeper = slot.selection?.isKeeper ?? false;
    if (keeper) keepersByManager[slot.currentManager.name] = (keepersByManager[slot.currentManager.name] ?? 0) + 1;
    return {
      id: slot.id,
      overall: slot.overall,
      round: slot.round,
      pickInRound: slot.pickInRound,
      originalManager: slot.originalManager.name,
      currentManager: slot.currentManager.name,
      player: slot.selection?.player.fullName ?? null,
      keeper,
    };
  });
  const checklist = goLiveChecklist({
    managers,
    rounds: draft.rounds,
    slotCount: slots.length,
    keepersByManager,
    playersImported: draft.events.length > 0,
  });
  return {
    season: draft.season,
    status: draft.status,
    rounds: draft.rounds,
    version: draft.version,
    managers,
    slots,
    trades: draft.trades.map((trade) => ({
      id: trade.boardId,
      name: trade.name,
      summary: trade.moves.map((move) => `#${move.slot.overall} ${move.fromManager.name} to ${move.toManager.name}`).join("; "),
    })),
    keepersByManager,
    playersImported: draft.events.length > 0,
    checks: checklist.checks,
    ready: checklist.ready && draft.status === "setup",
    scribes: draft.roles
      .filter((role) => role.role === "scribe")
      .map((role) => ({ managerId: role.managerId, email: role.manager.email, ownerName: null })),
  };
}
