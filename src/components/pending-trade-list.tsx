import { formatSynced } from "@/lib/present";
import type { PendingTrade } from "@/lib/espn/pending";

function when(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return formatSynced(date);
}

export function PendingTradeList({
  trades,
  teamId,
  teamNames,
  playerNames,
}: {
  trades: PendingTrade[];
  teamId: number;
  teamNames: { espnTeamId: number; name: string }[];
  playerNames: { espnPlayerId: number; fullName: string }[];
}) {
  const teams = new Map(teamNames.map((team) => [team.espnTeamId, team.name]));
  const players = new Map(playerNames.map((player) => [player.espnPlayerId, player.fullName]));

  if (trades.length === 0) {
    return <p className="empty-copy">No pending trades involve your team.</p>;
  }

  return (
    <ul className="trade-list">
      {trades.map((trade) => {
        const outgoing = trade.proposingTeamId === teamId;
        const otherIds = [
          ...new Set(
            trade.items.flatMap((item) => [item.fromTeamId, item.toTeamId]).filter((id) => id !== teamId),
          ),
        ];
        const others = otherIds.map((id) => teams.get(id) ?? `Team ${id}`).join(", ");
        const sending = trade.items.filter((item) => item.fromTeamId === teamId);
        const receiving = trade.items.filter((item) => item.toTeamId === teamId);
        return (
          <li key={trade.transactionId} className="trade-card">
            <h3>{outgoing ? `Outgoing to ${others || "another team"}` : `Incoming from ${teams.get(trade.proposingTeamId) ?? others}`}</h3>
            <p className="field-help">
              {trade.status} · Proposed {when(trade.proposedAt)} · Expires {when(trade.expiresAt)}
            </p>
            <div className="trade-sides">
              <div>
                <h4>You send</h4>
                <PlayerList items={sending} players={players} />
              </div>
              <div>
                <h4>You receive</h4>
                <PlayerList items={receiving} players={players} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function PlayerList({
  items,
  players,
}: {
  items: { playerId: number }[];
  players: Map<number, string>;
}) {
  if (items.length === 0) return <p className="field-help">No players</p>;
  return (
    <ul>
      {items.map((item) => (
        <li key={item.playerId}>{players.get(item.playerId) ?? `Player ${item.playerId}`}</li>
      ))}
    </ul>
  );
}
