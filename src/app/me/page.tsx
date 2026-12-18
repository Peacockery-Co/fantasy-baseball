import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { managerSignOutAction } from "@/app/manager-actions";
import { EspnCookieForm } from "@/components/espn-cookie-form";
import {
  LastMatchup,
  LineupBar,
  MyTeamHeader,
  RosterStats,
  TeamEligibility,
  TeamSchedule,
} from "@/components/my-team-board";
import { PendingTradeList } from "@/components/pending-trade-list";
import { ResyncButton } from "@/components/resync-button";
import { TeamTabs } from "@/components/team-tabs";
import { scoringTypeLabel } from "@/lib/espn/format";
import { parseMissedSeasons } from "@/lib/league-page";
import { loadManagerSeason, loadPendingTrades } from "@/lib/my-team";
import {
  espnTeamUrl,
  groupRoster,
  lastMatchupView,
  lineupPeriodLabel,
  periodIsDecided,
  readSlotList,
  scheduleForTeam,
  standingPlace,
  waiverLabel,
  type RosterPlayer,
} from "@/lib/my-team-view";
import { formatRecord, formatSynced, numericMap, teamNameAbbrev } from "@/lib/present";
import { readManagerId } from "@/lib/session";
import { ordinal } from "@/lib/team-directory";

export const metadata: Metadata = {
  title: "My Team",
};

function MissedNotice({ seasons }: { seasons: number[] }) {
  if (seasons.length === 0) return null;
  return (
    <p className="sample-banner" role="status">
      ESPN did not return {seasons.join(", ")}. Seasons already saved were kept.
    </p>
  );
}

export default async function MyTeamPage({
  searchParams,
}: {
  searchParams: Promise<{ missed?: string }>;
}) {
  const managerId = await readManagerId();
  if (!managerId) redirect("/sign-in");

  const season = await loadManagerSeason(managerId);
  if (!season) redirect("/sign-in");
  const query = await searchParams;
  const missedSeasons = parseMissedSeasons(query.missed);
  const { manager, league, team, hasCredentials } = season;

  if (!league || !team) {
    return (
      <main className="page-container">
        <div className="page-container-inner">
          <MissedNotice seasons={missedSeasons} />
          <section className="panel">
          <h1>My Team</h1>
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
        </div>
      </main>
    );
  }

  const players: RosterPlayer[] = team.rosterEntries.map((entry) => ({
    espnPlayerId: entry.espnPlayerId,
    fullName: entry.fullName,
    lineupSlotId: entry.lineupSlotId,
    slotLabel: entry.slotLabel,
    positionLabel: entry.positionLabel,
    proTeamAbbrev: entry.proTeamAbbrev,
    injuryStatus: entry.injuryStatus,
    eligibleSlots: readSlotList(entry.eligibleSlots),
    seasonStats: numericMap(entry.seasonStats),
    sortOrder: entry.sortOrder,
  }));
  const groups = groupRoster(players);
  const namedTeams = league.teams.map((entry) => ({
    espnTeamId: entry.espnTeamId,
    name: entry.name,
    abbrev: entry.abbrev.trim() || teamNameAbbrev(entry.name),
  }));
  const matchups = league.matchups;
  const place = standingPlace(league.teams, team.espnTeamId, league.scoringType);
  const matchup = lastMatchupView({
    matchups,
    teamId: team.espnTeamId,
    leagueId: league.id,
    scoringType: league.scoringType,
    teams: namedTeams,
  });
  const schedule = scheduleForTeam({
    matchups,
    teamId: team.espnTeamId,
    leagueId: league.id,
    scoringType: league.scoringType,
    teams: namedTeams,
  });
  const trades = await loadPendingTrades({
    managerId: manager.id,
    espnLeagueId: league.espnLeagueId,
    season: league.season,
    espnTeamId: team.espnTeamId,
    hasCredentials,
  });
  const playerNames = league.teams.flatMap((entry) => entry.rosterEntries);
  const sample = league.dataSource === "sample";

  return (
    <main className="page-container">
      <div className="page-container-inner">
        <MissedNotice seasons={missedSeasons} />
      <div className="mt-shell">
        <MyTeamHeader
          teamId={team.espnTeamId}
          abbrev={namedTeams.find((entry) => entry.espnTeamId === team.espnTeamId)?.abbrev ?? team.abbrev}
          name={team.name}
          record={formatRecord(team.wins, team.losses, team.ties)}
          place={place == null ? null : `${ordinal(place)} of ${league.teams.length}`}
          leagueName={league.name}
          leagueHref={`/leagues/${league.id}/scoreboard`}
          ownerName={team.ownerName}
          waiver={waiverLabel(team.waiverRank, league.size)}
        />
        <LastMatchup matchup={matchup} />
      </div>
      <LineupBar
        period={lineupPeriodLabel({
          currentMatchupPeriod: league.currentMatchupPeriod,
          matchupPeriodCount: league.matchupPeriodCount,
          currentPeriodDecided: periodIsDecided(matchups, league.currentMatchupPeriod),
        })}
        espnHref={espnTeamUrl(league.espnLeagueId, league.season, team.espnTeamId)}
      />
      <TeamTabs
        seasonLabel={`${league.season} season`}
        stats={<RosterStats season={league.season} batters={groups.batters} pitchers={groups.pitchers} />}
        schedule={<TeamSchedule rows={schedule} />}
        eligibility={<TeamEligibility players={[...groups.batters, ...groups.pitchers]} />}
      />
      <section className="panel" id="team-settings" aria-labelledby="mt-settings-title">
        <header className="panel-header">
          <h2 id="mt-settings-title">Team settings</h2>
          <p>
            {league.season} · {scoringTypeLabel(league.scoringType)} · Synced {formatSynced(league.syncedAt)}
          </p>
        </header>
        <div className="mt-settings-body">
          {sample ? (
            <p className="sample-note">Sample leagues are not fetched from ESPN.</p>
          ) : (
            <ResyncButton leagueId={league.id} />
          )}
          <div>
            <h3>Pending trades</h3>
            <p className="league-meta">Live proposals that involve your team. Nothing here is sent to ESPN.</p>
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
          </div>
          <form action={managerSignOutAction}>
            <button className="button-quiet" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </section>
      </div>
    </main>
  );
}
