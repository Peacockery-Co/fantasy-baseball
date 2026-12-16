import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { managerSignOutAction } from "@/app/manager-actions";
import { EspnCookieForm } from "@/components/espn-cookie-form";
import { PendingTradeList } from "@/components/pending-trade-list";
import { RosterTable } from "@/components/roster-table";
import { Scoreboard } from "@/components/scoreboard";
import { StatStandings } from "@/components/stat-standings";
import { scoringTypeLabel } from "@/lib/espn/format";
import { loadManagerSeason, loadPendingTrades } from "@/lib/my-team";
import { formatRecord, formatSynced, numericMap } from "@/lib/present";
import { compareScoringStats } from "@/lib/season-compare";
import { readManagerId } from "@/lib/session";

export const metadata: Metadata = {
  title: "My team",
};

export default async function MyTeamPage() {
  const managerId = await readManagerId();
  if (!managerId) redirect("/sign-in");

  const season = await loadManagerSeason(managerId);
  if (!season) redirect("/sign-in");
  const { manager, league, team, scoringItems, hasCredentials } = season;

  if (!league || !team) {
    return (
      <main className="page">
        <section className="panel">
          <h1>My team</h1>
          <p className="lede">
            Your team is not in the latest sync. Ask the commissioner to re-sync the league, or to
            send a new invite if you changed teams.
          </p>
          <form action={managerSignOutAction}>
            <button className="button-quiet" type="submit">
              Sign out
            </button>
          </form>
        </section>
      </main>
    );
  }

  const standings = compareScoringStats(
    league.teams.map((entry) => ({
      espnTeamId: entry.espnTeamId,
      valuesByStat: numericMap(entry.valuesByStat),
    })),
    team.espnTeamId,
    scoringItems,
  );
  const week = league.matchups.filter(
    (matchup) =>
      matchup.matchupPeriodId === league.currentMatchupPeriod &&
      (matchup.homeTeamEspnId === team.espnTeamId || matchup.awayTeamEspnId === team.espnTeamId),
  );
  const trades = await loadPendingTrades({
    managerId: manager.id,
    espnLeagueId: league.espnLeagueId,
    season: league.season,
    espnTeamId: team.espnTeamId,
    hasCredentials,
  });
  const playerNames = league.teams.flatMap((entry) => entry.rosterEntries);

  return (
    <main className="page">
      <div className="league-heading">
        <div>
          <p className="kicker">My team</p>
          <h1>{team.name}</h1>
          <p className="league-meta">
            {league.name} · {league.season} · {scoringTypeLabel(league.scoringType)} · {team.ownerName}{" "}
            · {formatRecord(team.wins, team.losses, team.ties)} · Synced {formatSynced(league.syncedAt)}
          </p>
        </div>
        <form action={managerSignOutAction}>
          <button className="button-quiet" type="submit">
            Sign out
          </button>
        </form>
      </div>
      <p className="field-help">
        <Link href={`/leagues/${league.id}`}>League standings</Link>
        {" · "}
        <Link href={`/leagues/${league.id}/scoreboard`}>Full scoreboard</Link>
      </p>
      <div className="stack">
        <section className="panel">
          <header className="panel-header">
            <h2>Category ranks</h2>
            <p>Where your season totals sit against the rest of the league, from the last sync.</p>
          </header>
          <StatStandings rows={standings} />
        </section>
        {week.length === 0 ? (
          <section className="panel">
            <header className="panel-header">
              <h2>This week</h2>
              <p>No matchup is stored for the current period.</p>
            </header>
          </section>
        ) : (
          <Scoreboard
            leagueId={league.id}
            scoringType={league.scoringType}
            scoringItems={scoringItems}
            teams={league.teams}
            matchups={week}
            periods={[league.currentMatchupPeriod]}
            period={league.currentMatchupPeriod}
            title="This week"
            description="Your current matchup from the last sync."
            showPeriodSelect={false}
          />
        )}
        <RosterTable leagueId={league.id} team={team} scoringItems={scoringItems} showHero={false} />
        <section className="panel">
          <header className="panel-header">
            <h2>Pending trades</h2>
            <p>Live proposals that involve your team. Nothing here is sent to ESPN.</p>
          </header>
          {trades.state === "ready" ? (
            <PendingTradeList
              trades={trades.trades}
              teamId={team.espnTeamId}
              teamNames={league.teams}
              playerNames={playerNames}
            />
          ) : null}
          {trades.state === "error" ? (
            <p className="form-error" role="alert">
              {trades.message}
            </p>
          ) : null}
          {trades.state === "absent" ? (
            <p className="empty-copy">Save your ESPN cookies to load pending trades.</p>
          ) : null}
          <EspnCookieForm connected={hasCredentials} />
        </section>
      </div>
    </main>
  );
}
