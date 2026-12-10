import type { Metadata } from "next";
import Link from "next/link";
import { EmptyDirectory, SectionFrame } from "@/components/section-frame";
import { loadDirectory } from "@/lib/load-directory";

export const metadata: Metadata = {
  title: "Drafts",
  description: "Draft results for the league.",
};

export default async function DraftsPage() {
  const directory = await loadDirectory();
  if (!directory) return <EmptyDirectory title="Drafts" />;

  return (
    <SectionFrame
      title="Drafts"
      lede="Pick-by-pick draft results for the league."
      sample={directory.sample}
      leagueName={directory.name}
    >
      <section className="panel">
        <p className="empty-copy">Draft results are not stored for this league yet.</p>
        <p className="teams-links section-links">
          <Link href="/">Team cards</Link>
          <Link href={`/leagues/${directory.currentId}`}>Standings</Link>
        </p>
      </section>
    </SectionFrame>
  );
}
