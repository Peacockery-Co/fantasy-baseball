import type { Metadata } from "next";
import Link from "next/link";
import { EmptyDirectory, SectionFrame } from "@/components/section-frame";
import { loadDirectory } from "@/lib/load-directory";
import type { DirectorySeasonLine } from "@/lib/team-directory";

export const metadata: Metadata = {
  title: "History",
  description: "Season-by-season finishes for the league.",
};

type HistoryRow = DirectorySeasonLine & { ownerName: string };

function placeRank(place: string): number {
  const value = Number.parseInt(place, 10);
  return Number.isFinite(value) ? value : 999;
}

function awardLabels(row: HistoryRow): string {
  const labels = [
    row.leagueChampionship ? "League champion" : null,
    row.regularSeasonTitle ? "Regular season winner" : null,
    row.playoffAppearance ? "Playoff appearance" : null,
  ].filter(Boolean);
  return labels.length > 0 ? labels.join(", ") : "—";
}

export default async function HistoryPage() {
  const directory = await loadDirectory();
  if (!directory) return <EmptyDirectory title="History" />;

  const bySeason = new Map<number, HistoryRow[]>();
  for (const entry of directory.entries) {
    for (const season of entry.seasons) {
      const rows = bySeason.get(season.season) ?? [];
      rows.push({ ...season, ownerName: entry.ownerName });
      bySeason.set(season.season, rows);
    }
  }

  const seasons = [...bySeason.keys()].sort((a, b) => b - a);

  return (
    <SectionFrame
      title="History"
      lede="Every season saved for this league, with finish, record, and awards."
      sample={directory.sample}
      leagueName={directory.name}
    >
      <div className="section-stack">
        {seasons.map((season) => {
          const rows = (bySeason.get(season) ?? []).sort(
            (a, b) => placeRank(a.place) - placeRank(b.place) || a.ownerName.localeCompare(b.ownerName),
          );
          return (
            <section key={season} className="panel">
              <header className="panel-header">
                <h2>{season}</h2>
                <p>{rows.length} teams</p>
              </header>
              <div className="table-scroll">
                <table className="grid">
                  <caption className="sr-only">{season} season results</caption>
                  <thead>
                    <tr>
                      <th scope="col">Finish</th>
                      <th scope="col">Manager</th>
                      <th scope="col">Team</th>
                      <th scope="col">Record</th>
                      <th scope="col">Awards</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={`${season}-${row.espnTeamId}`}>
                        <td>{row.place}</td>
                        <td>{row.ownerName}</td>
                        <td>
                          <Link href={`/leagues/${row.leagueId}/teams/${row.espnTeamId}`}>{row.teamName}</Link>
                        </td>
                        <td>{row.record}</td>
                        <td>{awardLabels(row)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </SectionFrame>
  );
}
