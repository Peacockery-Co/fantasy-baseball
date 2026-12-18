import {
  boardRows,
  draftExplorer2026,
  playerLine,
  tradeNames,
  type DraftExplorer,
  type DraftPick,
} from "./draft-board-view";

export type DraftSlot = {
  player: string;
  /** Kept from the previous season. */
  keeper?: boolean;
  /** Manager who used this slot after a trade. Absent when the column manager kept the pick. */
  pickedBy?: string;
  /** Short name of the first trade that moved the slot. */
  trade?: string;
};

/** Managers are round-1 order. Each round has one slot per manager, including even rounds that snake. */
export type DraftBoardTable = {
  season: number;
  managers: readonly string[];
  rounds: readonly (readonly DraftSlot[])[];
};

const explorers: readonly DraftExplorer[] = [draftExplorer2026];

export function draftExplorerFor(season: number): DraftExplorer | undefined {
  return explorers.find((explorer) => explorer.season === season);
}

function slotFromPick(pick: DraftPick, explorer: DraftExplorer): DraftSlot {
  const slot: DraftSlot = { player: playerLine(pick) };
  if (pick.keeper) slot.keeper = true;
  if (pick.path && pick.path[0] !== pick.manager) {
    slot.pickedBy = pick.manager;
    const [name] = tradeNames(pick, explorer.trades);
    if (name) slot.trade = name;
  }
  return slot;
}

function tableFromExplorer(explorer: DraftExplorer): DraftBoardTable {
  return {
    season: explorer.season,
    managers: explorer.managers,
    rounds: boardRows(explorer).map((row) => row.picks.map((pick) => slotFromPick(pick, explorer))),
  };
}

export function draftTableFor(season: number): DraftBoardTable | undefined {
  const explorer = draftExplorerFor(season);
  return explorer ? tableFromExplorer(explorer) : undefined;
}
