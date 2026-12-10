import type { Metadata } from "next";
import Link from "next/link";
import { EmptyDirectory, SectionFrame } from "@/components/section-frame";
import { loadDirectory } from "@/lib/load-directory";
import type { DirectorySeasonLine } from "@/lib/team-directory";

export const metadata: Metadata = {
  title: "Awards",
  description: "League championships, regular-season titles, and playoff appearances.",
};

type AwardRow = DirectorySeasonLine & { ownerName: string };

const GROUPS = [
  {
    title: "League championships",
    key: "leagueChampionship" as const,
    empty: "No league championships are stored.",
  },
  {
    title: "Regular season winners",
    key: "regularSeasonTitle" as const,
    empty: "No regular-season titles are stored.",
  },
  {
    title: "Playoff appearances",
    key: "playoffAppearance" as const,
    empty: "No playoff appearances are stored.",
  },
];

export default async function AwardsPage() {
  const directory = await loadDirectory();
  if (!directory) return <EmptyDirectory title="Awards" />;

  const rows: AwardRow[] = directory.entries.flatMap((entry) =>
    entry.seasons.map((season) => ({ ...season, ownerName: entry.ownerName })),
  );

  return (
    <SectionFrame
      title="Awards"
      lede="Championships, regular-season titles, and playoff appearances from every saved season."
      sample={directory.sample}
      leagueName={directory.name}
    >
      <div className="section-stack">
        {GROUPS.map((group) => {
          const winners = rows
            .filter((row) => row[group.key])
            .sort((a, b) => b.season - a.season || a.ownerName.localeCompare(b.ownerName));
          return (
            <section key={group.key} className="panel">
              <header className="panel-header">
                <h2>{group.title}</h2>
                <p>{winners.length}</p>
              </header>
              {winners.length === 0 ? (
                <p className="empty-copy">{group.empty}</p>
              ) : (
                <div className="table-scroll">
                  <table className="grid">
                    <caption className="sr-only">{group.title}</caption>
                    <thead>
                      <tr>
                        <th scope="col">Season</th>
                        <th scope="col">Manager</th>
                        <th scope="col">Team</th>
                        <th scope="col">Record</th>
                        <th scope="col">Finish</th>
                      </tr>
                    </thead>
                    <tbody>
                      {winners.map((row) => (
                        <tr key={`${group.key}-${row.season}-${row.espnTeamId}`}>
                          <td>{row.season}</td>
                          <td>{row.ownerName}</td>
                          <td>
                            <Link href={`/leagues/${row.leagueId}/teams/${row.espnTeamId}`}>{row.teamName}</Link>
                          </td>
                          <td>{row.record}</td>
                          <td>{row.place}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </SectionFrame>
  );
}
