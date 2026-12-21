import type { Metadata } from "next";
import { cookies } from "next/headers";
import { EspnConnect } from "@/components/espn-connect";
import {
  LastMatchup,
  LineupBar,
  MyTeamHeader,
  RosterStats,
  TeamEligibility,
  TeamSchedule,
} from "@/components/my-team-board";
import { TeamTabs } from "@/components/team-tabs";
import { TradeDesk } from "@/components/trade-desk";
import { loadCurrentEspnLeague } from "@/lib/current-league";
import { scoringTypeLabel } from "@/lib/espn/format";
import { loadTeamSeason } from "@/lib/my-team";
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
import { TEAM_COOKIE, parseTeamChoice } from "@/lib/team-choice";
import { ordinal } from "@/lib/team-directory";

export const metadata: Metadata = {
  title: "My Team",
};

export default async function MyTeamPage() {
  const current = await loadCurrentEspnLeague();
  if (!current) {
    return (
      <main className="page-container">
        <div className="page-container-inner">
          <section className="panel">
            <h1>My Team</h1>
            <p className="lede">No league has been synced from ESPN yet.</p>
          </section>
        </div>
      </main>
    );
  }

  const choice = parseTeamChoice((await cookies()).get(TEAM_COOKIE)?.value);
  // Development only: point the trade screen at the extension's test league.
  const testLeagueId = Number(process.env.FBA_TRADE_TEST_LEAGUE_ID) || null;
  const season = choice === null ? null : await loadTeamSeason(current.espnLeagueId, choice);
  const league = season?.league;
  const team = season?.team;

  if (!league || !team) {
    return (
      <main className="page-container">
        <div className="page-container-inner">
          <section className="panel connect-panel">
            <h1>Connect to ESPN</h1>
            <EspnConnect leagueId={testLeagueId ?? current.espnLeagueId} />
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

  return (
    <main className="page-container">
      <div className="page-container-inner">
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
      <section className="panel" id="trades" aria-labelledby="mt-trades-title">
        <header className="panel-header">
          <h2 id="mt-trades-title">Trades</h2>
          <p>
            {league.season} · {scoringTypeLabel(league.scoringType)} · Synced {formatSynced(league.syncedAt)}
          </p>
        </header>
        <div className="mt-settings-body">
          <TradeDesk
            key={team.espnTeamId}
            leagueId={testLeagueId ?? league.espnLeagueId}
            expectedTeamId={testLeagueId === null ? team.espnTeamId : null}
          />
        </div>
      </section>
      </div>
    </main>
  );
}
