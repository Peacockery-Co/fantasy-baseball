import {
  isDraftPosition,
  slotOwner,
  type DraftExplorer,
  type DraftPick,
  type DraftPosition,
  type DraftTrade,
} from "./draft-board-view";

export type DraftSlotRecord = {
  overall: number;
  round: number;
  pickInRound: number;
  originalManager: string;
  currentManager: string;
  player: string;
  pos: DraftPosition;
  mlb: string | null;
  keeper: boolean;
};

export type DraftTradeRecord = {
  id: number;
  name: string;
  teams: readonly string[];
  moves: readonly { from: string; to: string; pick: number }[];
};

export type DraftRecords = {
  season: number;
  managers: readonly string[];
  slots: readonly DraftSlotRecord[];
  trades: readonly DraftTradeRecord[];
};

/** Round 1 follows `order`. Even rounds snake back. `overall` is 1-based. */
export function originalSlotOwner(order: readonly string[], overall: number, round: number): string {
  const teams = order.length;
  const index = (overall - 1) % teams;
  const column = round % 2 === 1 ? index : teams - 1 - index;
  return order[column] ?? "";
}

export function recordsFromExplorer(explorer: DraftExplorer): DraftRecords {
  return {
    season: explorer.season,
    managers: explorer.managers,
    slots: explorer.picks.map((pick) => ({
      overall: pick.pick,
      round: pick.round,
      pickInRound: pick.slot,
      originalManager: slotOwner(pick),
      currentManager: pick.manager,
      player: pick.player,
      pos: pick.pos,
      mlb: pick.mlb,
      keeper: pick.keeper,
    })),
    trades: explorer.trades.map((trade) => ({
      id: trade.id,
      name: trade.name,
      teams: trade.teams,
      moves: trade.moves,
    })),
  };
}

function pathForSlot(
  originalManager: string,
  overall: number,
  trades: readonly DraftTradeRecord[],
): { path: readonly string[] | null; tradeIds: readonly number[] } {
  const hops = trades
    .flatMap((trade) => trade.moves.filter((move) => move.pick === overall).map((move) => ({ tradeId: trade.id, move })))
    .sort((a, b) => a.tradeId - b.tradeId);

  if (hops.length === 0) return { path: null, tradeIds: [] };

  const path = [originalManager];
  for (const hop of hops) path.push(hop.move.to);
  return { path, tradeIds: hops.map((hop) => hop.tradeId) };
}

export function explorerFromDraft(records: DraftRecords): DraftExplorer {
  const teams = records.managers.length;
  const trades: DraftTrade[] = records.trades
    .map((trade) => ({
      id: trade.id,
      name: trade.name,
      teams: trade.teams,
      moves: trade.moves,
    }))
    .sort((a, b) => a.id - b.id);

  const picks: DraftPick[] = [...records.slots]
    .sort((a, b) => a.overall - b.overall)
    .map((slot) => {
      const { path, tradeIds } = pathForSlot(slot.originalManager, slot.overall, records.trades);
      const column = records.managers.indexOf(slot.originalManager);
      return {
        pick: slot.overall,
        round: slot.round,
        slot: slot.pickInRound || ((slot.overall - 1) % teams) + 1,
        column: column >= 0 ? column : 0,
        manager: slot.currentManager,
        player: slot.player,
        pos: isDraftPosition(slot.pos) ? slot.pos : "DH",
        mlb: slot.mlb,
        keeper: slot.keeper,
        path,
        tradeIds,
      };
    });

  return {
    season: records.season,
    managers: records.managers,
    picks,
    trades,
  };
}
