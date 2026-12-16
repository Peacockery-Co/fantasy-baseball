import Link from "next/link";
import { formatStatValue, statLabel } from "@/lib/espn/format";
import type { ScoringItem } from "@/lib/espn/types";
import { badgeColor, formatRecord, injuryPresentation, numericMap } from "@/lib/present";

export interface RosterPlayerRow {
  espnPlayerId: number;
  fullName: string;
  slotLabel: string;
  positionLabel: string;
  proTeamAbbrev: string;
  injuryStatus: string;
  seasonStats: unknown;
}

export function RosterTable({
  leagueId,
  team,
  scoringItems,
  showHero = true,
}: {
  leagueId: string;
  team: {
    espnTeamId: number;
    name: string;
    abbrev: string;
    ownerName: string;
    wins: number;
    losses: number;
    ties: number;
    streak: string;
    divisionName: string | null;
    rosterEntries: RosterPlayerRow[];
  };
  scoringItems: ScoringItem[];
  showHero?: boolean;
}) {
  return (
    <div className="stack">
      {showHero ? (
      <section className="panel team-hero">
        <span className="badge badge-lg" style={{ background: badgeColor(team.espnTeamId) }}>
          {team.abbrev}
        </span>
        <div>
          <p className="kicker">{team.divisionName ?? "Roster"}</p>
          <h2>{team.name}</h2>
          <p>
            {team.ownerName} · {formatRecord(team.wins, team.losses, team.ties)} · Streak {team.streak}
          </p>
        </div>
        <Link className="text-link" href={`/leagues/${leagueId}`}>
          Back to standings
        </Link>
      </section>
      ) : null}
      <section className="panel">
        <header className="panel-header">
          <h2>Roster</h2>
          <p>Lineup slots, positions, and season totals from the last sync.</p>
        </header>
        {team.rosterEntries.length === 0 ? (
          <p className="empty-copy">ESPN did not return a roster for this team.</p>
        ) : (
          <div className="table-scroll">
            <table className="grid roster-grid">
              <caption className="sr-only">{team.name} roster</caption>
              <thead>
                <tr>
                  <th>Slot</th>
                  <th>Player</th>
                  <th>Pos</th>
                  <th>MLB</th>
                  <th>Status</th>
                  {scoringItems.map((item) => (
                    <th key={item.statId} className="num">{statLabel(item.statId)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {team.rosterEntries.map((player) => {
                  const injury = injuryPresentation(player.injuryStatus);
                  const stats = numericMap(player.seasonStats);
                  return (
                    <tr key={player.espnPlayerId}>
                      <td>
                        <span className="slot">{player.slotLabel}</span>
                      </td>
                      <td>
                        <strong>{player.fullName}</strong>
                      </td>
                      <td>{player.positionLabel}</td>
                      <td>{player.proTeamAbbrev}</td>
                      <td className={`status status-${injury.tone}`}>{injury.text}</td>
                      {scoringItems.map((item) => (
                        <td key={item.statId} className="num">
                          {stats[String(item.statId)] === undefined
                            ? "—"
                            : formatStatValue(item.statId, stats[String(item.statId)])}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
