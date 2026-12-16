import { formatStatValue, statLabel } from "@/lib/espn/format";
import type { StatStanding } from "@/lib/season-compare";

export function StatStandings({ rows }: { rows: StatStanding[] }) {
  if (rows.length === 0) {
    return <p className="empty-copy">This league has no scoring categories stored.</p>;
  }

  return (
    <div className="table-scroll">
      <table className="grid">
        <caption className="sr-only">Where this team ranks on each scoring category</caption>
        <thead>
          <tr>
            <th>Stat</th>
            <th className="num">Value</th>
            <th className="num">Rank</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.statId}>
              <td>
                {statLabel(row.statId)}
                {row.isReverseItem ? <span className="reverse-mark">↓</span> : null}
              </td>
              <td className="num">{row.value === null ? "—" : formatStatValue(row.statId, row.value)}</td>
              <td className="num">
                {row.rank} of {row.of}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
