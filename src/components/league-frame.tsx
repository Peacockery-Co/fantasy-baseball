import Link from "next/link";
import { scoringTypeLabel } from "@/lib/espn/format";
import { formatSynced } from "@/lib/present";
import { ResyncButton } from "./resync-button";

export function LeagueFrame({
  league,
  active,
  hasCredentials,
  missedSeasons,
  children,
}: {
  league: {
    id: string;
    name: string;
    season: number;
    scoringType: string;
    espnLeagueId: number;
    dataSource: string;
    syncedAt: Date;
    isPublic: boolean;
  };
  active: "league" | "scoreboard";
  hasCredentials: boolean;
  missedSeasons?: number[];
  children: React.ReactNode;
}) {
  const sample = league.dataSource === "sample";

  return (
    <div className="page">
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
      <div className="league-heading">
        <div>
          <p className="kicker">Fantasy baseball</p>
          <h1>{league.name}</h1>
          <p className="league-meta">
            {league.season} · {scoringTypeLabel(league.scoringType)} · ESPN {league.espnLeagueId} ·{" "}
            {league.isPublic ? "Public" : "Private"} · Synced {formatSynced(league.syncedAt)}
            {hasCredentials ? " · ESPN sign-in saved for re-sync" : ""}
          </p>
        </div>
        {sample ? (
          <p className="sample-note">Sample leagues are not fetched from ESPN.</p>
        ) : (
          <ResyncButton leagueId={league.id} />
        )}
      </div>
      <nav className="league-tabs" aria-label="League">
        <Link href={`/leagues/${league.id}`} aria-current={active === "league" ? "page" : undefined}>
          League
        </Link>
        <Link
          href={`/leagues/${league.id}/scoreboard`}
          aria-current={active === "scoreboard" ? "page" : undefined}
        >
          Scoreboard
        </Link>
      </nav>
      {children}
    </div>
  );
}
