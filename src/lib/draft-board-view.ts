import raw from "./draft-board-2026.json";

export type DraftPick = {
  pick: number;
  round: number;
  /** 1-based spot in the round, in the order the pick was made. */
  slot: number;
  /** Column of the original slot owner. Columns follow round 1 order. */
  column: number;
  /** Manager who made the pick. */
  manager: string;
  player: string;
  /** Primary fantasy position. Stickers are colored by this. */
  pos: DraftPosition;
  mlb: string | null;
  keeper: boolean;
  /** Slot owner first, drafter last. Absent when the slot owner made the pick. */
  path: readonly string[] | null;
  tradeIds: readonly number[];
};

export type DraftTradeMove = {
  from: string;
  to: string;
  pick: number;
};

export type DraftTrade = {
  id: number;
  name: string;
  teams: readonly string[];
  moves: readonly DraftTradeMove[];
};

export type DraftExplorer = {
  season: number;
  managers: readonly string[];
  picks: readonly DraftPick[];
  trades: readonly DraftTrade[];
};

export type DraftFilters = {
  query: string;
  team: string;
  keepers: boolean;
  traded: boolean;
};

export const BOARD_VIEWS = ["board", "teams", "trades", "list"] as const;
export type BoardView = (typeof BOARD_VIEWS)[number];

export const SORT_KEYS = ["pick", "round", "manager", "player", "from"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDirection = "asc" | "desc";

export const DRAFT_POSITIONS = ["SP", "RP", "C", "1B", "2B", "3B", "SS", "OF", "DH"] as const;
export type DraftPosition = (typeof DRAFT_POSITIONS)[number];

export function isDraftPosition(value: string): value is DraftPosition {
  return (DRAFT_POSITIONS as readonly string[]).includes(value);
}

const TEAM_COLORS = [
  "var(--badge-1)",
  "var(--badge-5)",
  "var(--badge-4)",
  "var(--badge-2)",
  "var(--badge-9)",
  "var(--badge-10)",
  "var(--badge-7)",
  "var(--badge-11)",
  "var(--badge-3)",
  "var(--badge-12)",
  "var(--badge-8)",
  "var(--badge-6)",
] as const;

const teamCount = raw.order.length;

function columnFor(pick: number, round: number): number {
  const index = (pick - 1) % teamCount;
  return round % 2 === 1 ? index : teamCount - 1 - index;
}

export const draftExplorer2026: DraftExplorer = {
  season: 2026,
  managers: raw.order,
  picks: raw.picks
    .map((pick) => ({
      pick: pick.pick,
      round: pick.round,
      slot: ((pick.pick - 1) % teamCount) + 1,
      column: columnFor(pick.pick, pick.round),
      manager: pick.mgr,
      player: pick.player,
      pos: isDraftPosition(pick.pos) ? pick.pos : "DH",
      mlb: pick.mlb,
      keeper: pick.keeper,
      path: pick.path,
      tradeIds: pick.tid,
    }))
    .sort((a, b) => a.pick - b.pick),
  trades: raw.trades.map((trade) => ({
    id: trade.id,
    name: trade.name,
    teams: trade.teams,
    moves: trade.moves,
  })),
};

export type BoardRound = {
  round: number;
  direction: "forward" | "back";
  picks: DraftPick[];
};

export function isBoardView(value: string): value is BoardView {
  return (BOARD_VIEWS as readonly string[]).includes(value);
}

export function teamColor(manager: string, managers: readonly string[]): string {
  const index = managers.indexOf(manager);
  return TEAM_COLORS[index] ?? "var(--muted-foreground)";
}

export function slotLabel(pick: DraftPick): string {
  return `${pick.round}.${String(pick.slot).padStart(2, "0")}`;
}

export function playerLine(pick: DraftPick): string {
  return pick.player;
}

function jitter(seed: number, salt: number): number {
  const value = Math.sin(seed * 12.9898 + salt) * 43758.5453;
  return value - Math.floor(value);
}

/** A stable little tilt so each sticker looks stuck on by hand. */
export function stickerShift(pick: number): { x: string; y: string; r: string } {
  return {
    r: `${(jitter(pick, 1) * 2.4 - 1.2).toFixed(2)}deg`,
    x: `${(jitter(pick, 2) * 4 - 2).toFixed(1)}px`,
    y: `${(jitter(pick, 3) * 3 - 1.5).toFixed(1)}px`,
  };
}

export function headerTilt(index: number): string {
  return `${(jitter(index, 9) * 2 - 1).toFixed(2)}deg`;
}

export function stickerName(player: string): { first: string; last: string } {
  const [first, ...rest] = player.split(" ");
  const last = rest.join(" ");
  return { first: first ?? player, last: last || first || player };
}

export function slotOwner(pick: DraftPick): string {
  return pick.path?.[0] ?? pick.manager;
}

export function tradeNames(pick: DraftPick, trades: readonly DraftTrade[]): string[] {
  return pick.tradeIds.flatMap((id) => {
    const trade = trades.find((item) => item.id === id);
    return trade ? [trade.name] : [];
  });
}

export function boardRows(explorer: DraftExplorer): BoardRound[] {
  const rounds: BoardRound[] = [];
  for (const pick of explorer.picks) {
    const existing = rounds.find((row) => row.round === pick.round);
    if (existing) existing.picks.push(pick);
    else {
      rounds.push({
        round: pick.round,
        direction: pick.round % 2 === 1 ? "forward" : "back",
        picks: [pick],
      });
    }
  }
  return rounds.map((row) => ({
    ...row,
    picks: [...row.picks].sort((a, b) => a.column - b.column),
  }));
}

export function boardStats(explorer: DraftExplorer) {
  const keepers = explorer.picks.filter((pick) => pick.keeper).length;
  const teams = explorer.managers.length;
  return {
    picks: explorer.picks.length,
    keepers,
    keepersPerTeam: teams > 0 && keepers % teams === 0 ? keepers / teams : null,
    traded: explorer.picks.filter((pick) => pick.path !== null).length,
    trades: explorer.trades.length,
    teams,
    rounds: explorer.picks.reduce((max, pick) => Math.max(max, pick.round), 0),
  };
}

export function filtersActive(filters: DraftFilters): boolean {
  return filters.team !== "" || filters.keepers || filters.traded || filters.query.trim() !== "";
}

export function pickMatches(pick: DraftPick, filters: DraftFilters): boolean {
  if (filters.team && pick.manager !== filters.team) return false;
  if (filters.keepers && !pick.keeper) return false;
  if (filters.traded && pick.path === null) return false;
  const query = filters.query.trim().toLowerCase();
  if (query && !pick.player.toLowerCase().includes(query)) return false;
  return true;
}

export function tradeMatches(trade: DraftTrade, picks: readonly DraftPick[], filters: DraftFilters): boolean {
  if (filters.team && !trade.teams.includes(filters.team)) return false;
  const query = filters.query.trim().toLowerCase();
  if (!query) return true;
  return trade.moves.some((move) => {
    const pick = picks.find((item) => item.pick === move.pick);
    return pick?.player.toLowerCase().includes(query) ?? false;
  });
}

export function rosterFor(explorer: DraftExplorer, manager: string): DraftPick[] {
  return explorer.picks.filter((pick) => pick.manager === manager);
}

export function dealtFor(explorer: DraftExplorer, manager: string): DraftPick[] {
  return explorer.picks.filter((pick) => pick.path?.[0] === manager);
}

export function sortPicks(picks: readonly DraftPick[], key: SortKey, direction: SortDirection): DraftPick[] {
  const sign = direction === "asc" ? 1 : -1;
  const value = (pick: DraftPick): string | number => {
    if (key === "from") return pick.path?.[0] ?? "";
    if (key === "manager") return pick.manager;
    if (key === "player") return pick.player.toLowerCase();
    if (key === "round") return pick.round;
    return pick.pick;
  };
  return [...picks].sort((a, b) => {
    const left = value(a);
    const right = value(b);
    if (left > right) return sign;
    if (left < right) return -sign;
    return (a.pick - b.pick) * sign;
  });
}

export function resultCount(
  view: BoardView,
  active: boolean,
  matched: number,
  totalPicks: number,
  visibleTrades: number,
  totalTrades: number,
): string {
  if (view === "trades") return `${visibleTrades} of ${totalTrades} trades`;
  if (!active) return `${totalPicks} picks`;
  return `${matched} of ${totalPicks} picks`;
}
