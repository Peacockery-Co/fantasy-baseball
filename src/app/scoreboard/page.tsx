import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { loadDirectory } from "@/lib/load-directory";

export const metadata: Metadata = {
  title: "Scoreboard",
  description: "Head-to-head results for the current season.",
};

export default async function ScoreboardIndexPage() {
  const directory = await loadDirectory();
  if (directory) redirect(`/leagues/${directory.currentId}/scoreboard`);

  return (
    <main className="page-container">
      <div className="page-container-inner">
        <section className="widget dash-empty-home">
          <h1>Scoreboard</h1>
          <p>No teams are stored yet.</p>
          <p className="teams-links">
            <Link href="/sync">Sync a league</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
