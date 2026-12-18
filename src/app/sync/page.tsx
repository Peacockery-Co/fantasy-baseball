import type { Metadata } from "next";
import Link from "next/link";
import { SyncForm } from "@/components/sync-form";

export const metadata: Metadata = {
  title: "Sync a league",
};

export default function SyncPage() {
  return (
    <main className="page-container">
      <div className="page-container-inner">
        <section className="hero">
          <p className="kicker">League setup</p>
          <h1>Sync a league</h1>
          <p className="lede">
            Save this ESPN league for good: every season ESPN still has, with teams, owners, rosters,
            and scoreboards. Later syncs update those seasons and keep the older ones.
          </p>
          <p>
            <Link href="/commissioner">Invite a manager</Link>
          </p>
          <SyncForm />
        </section>
      </div>
    </main>
  );
}
