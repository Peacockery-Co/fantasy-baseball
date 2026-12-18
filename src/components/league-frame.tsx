import Link from "next/link";

export function LeagueFrame({
  league,
  active,
  missedSeasons,
  children,
}: {
  league: {
    id: string;
    name: string;
    dataSource: string;
  };
  active: "scoreboard" | "team";
  missedSeasons?: number[];
  children: React.ReactNode;
}) {
  const sample = league.dataSource === "sample";
  const notices = (
    <>
      {sample ? (
        <p className="sample-banner" role="status">
          Sample data. {league.name} is a fictional league stored in this app so the standings,
          roster, and scoreboard can be reviewed without a live ESPN sync.
        </p>
      ) : null}
      {missedSeasons && missedSeasons.length > 0 ? (
        <p className="sample-banner" role="status">
          ESPN did not return {missedSeasons.join(", ")}. Seasons already saved were kept.
        </p>
      ) : null}
    </>
  );

  return (
    <main className="page-container">
      <div className="page-container-inner">
        {notices}
        {active === "team" ? (
          <nav className="league-tabs" aria-label="League">
            <Link href={`/leagues/${league.id}/scoreboard`}>Scoreboard</Link>
          </nav>
        ) : null}
        {children}
      </div>
    </main>
  );
}
