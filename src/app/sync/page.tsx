import type { Metadata } from "next";
import { SyncForm } from "@/components/sync-form";

export const metadata: Metadata = {
  title: "Sync a league",
};

export default function SyncPage() {
  return (
    <main className="home">
      <section className="hero">
        <p className="kicker">League setup</p>
        <h1>Sync a league</h1>
        <p className="lede">
          Bring an ESPN Fantasy Baseball league into Peacockery: teams, owners, rosters, and the
          head-to-head scoreboard. This slice only reads from ESPN.
        </p>
        <SyncForm />
      </section>
    </main>
  );
}
