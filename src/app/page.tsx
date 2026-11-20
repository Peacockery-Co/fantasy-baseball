import Link from "next/link";
import { SyncForm } from "@/components/sync-form";
import { scoringTypeLabel } from "@/lib/espn/format";
import { prisma } from "@/lib/db";
import { formatSynced } from "@/lib/present";

export default async function HomePage() {
  const leagues = await prisma.league.findMany({
    orderBy: { syncedAt: "desc" },
    select: {
      id: true,
      name: true,
      season: true,
      scoringType: true,
      espnLeagueId: true,
      dataSource: true,
      syncedAt: true,
      size: true,
    },
  });

  return (
    <main className="home">
      <section className="hero">
        <p className="kicker">League setup</p>
        <h1>Sync Your League</h1>
        <p className="lede">
          Bring an ESPN Fantasy Baseball league into Peacockery: teams, owners, rosters, and the
          head-to-head scoreboard. This slice only reads from ESPN.
        </p>
        <SyncForm />
      </section>
      <section className="league-list">
        <h2>Leagues on this server</h2>
        {leagues.length === 0 ? (
          <p className="field-help">No leagues yet. Sync one above, or seed the sample Harbor League.</p>
        ) : (
          <ul>
            {leagues.map((league) => (
              <li key={league.id}>
                <Link href={`/leagues/${league.id}`}>
                  <span>
                    <strong>{league.name}</strong>
                    <small>
                      {" "}
                      · {league.season} · {scoringTypeLabel(league.scoringType)} · {league.size} teams
                      {league.dataSource === "sample" ? " · Sample data" : ""}
                    </small>
                  </span>
                  <small>Synced {formatSynced(league.syncedAt)}</small>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
