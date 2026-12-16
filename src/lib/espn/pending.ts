export interface PendingTradeItem {
  playerId: number;
  fromTeamId: number;
  toTeamId: number;
}

export interface PendingTrade {
  transactionId: string;
  status: string;
  proposingTeamId: number;
  proposedAt: string | null;
  expiresAt: string | null;
  items: PendingTradeItem[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function finiteNumber(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function epochToIso(value: unknown): string | null {
  const parsed = finiteNumber(value);
  if (parsed === null || parsed <= 0) return null;
  const ms = parsed < 10_000_000_000 ? parsed * 1000 : parsed;
  return new Date(ms).toISOString();
}

const CLOSED = new Set(["CANCELLED", "CANCELED", "FAILED", "EXECUTED", "DECLINED", "REJECTED", "VETOED"]);

function isOpenTrade(tx: Record<string, unknown>): boolean {
  const type = str(tx.type).toUpperCase();
  if (type && type !== "TRADE_PROPOSAL" && type !== "TRADE") return false;
  if (tx.isPending === false) return false;
  const status = str(tx.status).toUpperCase();
  if (CLOSED.has(status)) return false;
  return status === "PENDING" || status === "PROPOSED" || status === "" || tx.isPending === true;
}

function parseItem(value: unknown): PendingTradeItem | null {
  if (!isRecord(value)) return null;
  const type = str(value.type).toUpperCase();
  if (type && type !== "TRADE") return null;
  const playerId = finiteNumber(value.playerId);
  const fromTeamId = finiteNumber(value.fromTeamId);
  const toTeamId = finiteNumber(value.toTeamId);
  if (playerId === null || fromTeamId === null || toTeamId === null) return null;
  return { playerId, fromTeamId, toTeamId };
}

function parseTrade(value: unknown): PendingTrade | null {
  if (!isRecord(value) || !isOpenTrade(value)) return null;
  const transactionId =
    typeof value.id === "number" && Number.isFinite(value.id)
      ? String(value.id)
      : str(value.id).trim();
  if (!transactionId) return null;
  const items = Array.isArray(value.items)
    ? value.items.flatMap((item) => {
        const parsed = parseItem(item);
        return parsed ? [parsed] : [];
      })
    : [];
  if (items.length === 0) return null;
  const proposing = finiteNumber(value.teamId) ?? items[0].fromTeamId;
  return {
    transactionId,
    status: str(value.status).toUpperCase() || "PENDING",
    proposingTeamId: proposing,
    proposedAt: epochToIso(value.proposedDate),
    expiresAt: epochToIso(value.processDate ?? value.expirationDate),
    items,
  };
}

export function parsePendingTransactions(raw: unknown): PendingTrade[] {
  const records = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.transactions)
      ? raw.transactions
      : [];
  return records.flatMap((entry) => {
    const trade = parseTrade(entry);
    return trade ? [trade] : [];
  });
}

export function tradesForTeam(trades: PendingTrade[], espnTeamId: number): PendingTrade[] {
  return trades.filter(
    (trade) =>
      trade.proposingTeamId === espnTeamId ||
      trade.items.some((item) => item.fromTeamId === espnTeamId || item.toTeamId === espnTeamId),
  );
}
