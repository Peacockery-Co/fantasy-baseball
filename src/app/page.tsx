import type { Metadata } from "next";
import Link from "next/link";
import { HomeDashboard } from "@/components/home-dashboard";
import { loadHome } from "@/lib/load-home";

export async function generateMetadata(): Promise<Metadata> {
  const home = await loadHome();
  return {
    title: home?.name ?? "Home",
    description: home
      ? `This week, standings, and career leaders for ${home.name}.`
      : "League dashboard for standings, scoreboard, and career leaders.",
  };
}

export default async function HomePage() {
  const home = await loadHome();

  if (!home) {
    return (
      <main className="home-board">
        <div className="home-board-inner">
          <section className="widget dash-empty-home">
            <h1>Home</h1>
            <p>No teams are stored yet.</p>
            <p className="teams-links">
              <Link href="/sync">Sync a league</Link>
            </p>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="home-board">
      <div className="home-board-inner">
        {home.sample ? (
          <p className="teams-note">Sample data for {home.name}. These records are stored in the app.</p>
        ) : null}
        <HomeDashboard board={home} />
      </div>
    </main>
  );
}
