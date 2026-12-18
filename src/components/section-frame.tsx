import type { ReactNode } from "react";
import Link from "next/link";

export function EmptyDirectory({ title }: { title: string }) {
  return (
    <main className="page-container">
      <div className="page-container-inner">
        <header className="section-heading">
          <h1>{title}</h1>
          <p className="teams-lede">No teams are stored yet.</p>
        </header>
        <p className="teams-links">
          <Link href="/sync">Sync a league</Link>
        </p>
      </div>
    </main>
  );
}

export function SectionFrame({
  title,
  lede,
  sample,
  leagueName,
  children,
}: {
  title: string;
  lede: string;
  sample: boolean;
  leagueName: string;
  children: ReactNode;
}) {
  return (
    <main className="page-container">
      <div className="page-container-inner">
        <header className="section-heading">
          <h1>{title}</h1>
          <p className="teams-lede">{lede}</p>
        </header>
        {sample ? (
          <p className="teams-note">Sample data for {leagueName}. These records are stored in the app.</p>
        ) : null}
        {children}
      </div>
    </main>
  );
}
