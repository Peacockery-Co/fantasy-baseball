import type { ArchiveQuery } from "@/lib/archive-query";
import { PlayerName } from "@/components/player-headshot";
import { TeamChip } from "@/components/team-chip";
import { loadLeagueTrades, type TradeSideView } from "@/lib/load-trades";
import { isShadedRow } from "@/lib/row-band";
import type { DirectoryView } from "@/lib/load-directory";

function Side({ side }: { side: TradeSideView }) {
  return <TeamChip name={side.name} teamId={side.teamId} href={side.href} />;
}

export async function LeagueTrades({
  query,
  directory,
}: {
  query: ArchiveQuery;
  directory: DirectoryView | null;
}) {
  if (!directory) {
    return <p className="archive-empty">No seasons are stored yet. Sync a league to read its trades.</p>;
  }

  const result = await loadLeagueTrades({
    season: query.season,
    manager: query.manager,
    sample: directory.sample,
    entries: directory.entries,
  });

  if (result.state !== "ready") {
    return (
      <p className="archive-empty" role="alert">
        {result.message}
      </p>
    );
  }

  const seasonCount = new Set(result.trades.map((row) => row.season)).size;

  return (
    <>
      {result.trades.length === 0 ? (
        <p className="archive-empty">No completed trades match these filters.</p>
      ) : (
        <div className="table-scroll trade-history">
          <table className="archive-grid">
            <caption className="sr-only">Completed trades</caption>
            <thead>
              <tr>
                <th scope="col">Player</th>
                <th scope="col">Date</th>
                <th scope="col">Traded from</th>
                <th scope="col">Traded to</th>
                <th scope="col">Pick #</th>
              </tr>
            </thead>
            <tbody>
              {result.trades.map((trade, index) => (
                <tr
                  key={trade.id}
                  className={isShadedRow(index, trade.season, seasonCount) ? "shade" : undefined}
                >
                  <td>
                    <PlayerName playerId={trade.playerId} name={trade.player} />
                  </td>
                  <td>{trade.when}</td>
                  <td>
                    <Side side={trade.from} />
                  </td>
                  <td>
                    <Side side={trade.to} />
                  </td>
                  <td className="trade-pick">{trade.pick ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {result.note ? <p className="archive-footnote">{result.note}</p> : null}
    </>
  );
}
