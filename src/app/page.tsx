import type { Metadata } from "next";
import Link from "next/link";
import { TeamDirectory } from "@/components/team-directory";
import { loadDirectory } from "@/lib/load-directory";

export const metadata: Metadata = {
  title: "Teams",
  description: "Owners, career records, and season history for the league.",
};

export default async function HomePage() {
  const directory = await loadDirectory();

  if (!directory) {
    return (
      <main className="teams-home">
        <div className="teams-home-inner">
          <h1>Teams</h1>
          <p className="teams-lede">No teams are stored yet.</p>
          <p className="teams-links">
            <Link href="/sync">Sync a league</Link>
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="teams-home">
      <div className="teams-home-inner">
        <h1 className="sr-only">Teams</h1>
        {directory.sample ? (
          <p className="teams-note">
            Sample data for {directory.name}. These records are stored in the app.
          </p>
        ) : null}
        <p className="teams-links">
          <Link href={`/leagues/${directory.currentId}`}>Standings</Link>
          <Link href={`/leagues/${directory.currentId}/scoreboard`}>Scoreboard</Link>
        </p>
        <TeamDirectory entries={directory.entries} />
      </div>
    </main>
  );
}
