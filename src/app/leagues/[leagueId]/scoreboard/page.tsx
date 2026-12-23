import type { Metadata } from "next";
import { LeagueFrame } from "@/components/league-frame";
import { Scoreboard } from "@/components/scoreboard";
import { loadLeague, parseMissedSeasons } from "@/lib/league-page";
import { ensureScoreboardMedia } from "@/lib/scoreboard-media";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ leagueId: string }>;
}): Promise<Metadata> {
  const { leagueId } = await params;
  const { league } = await loadLeague(leagueId);
  return { title: `${league.name} scoreboard` };
}

export default async function ScoreboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ leagueId: string }>;
  searchParams: Promise<{ period?: string; missed?: string }>;
}) {
  const { leagueId } = await params;
  const query = await searchParams;
  await ensureScoreboardMedia(leagueId);
  const { league, scoringItems } = await loadLeague(leagueId);
  const periods = [...new Set(league.matchups.map((matchup) => matchup.matchupPeriodId))].sort(
    (a, b) => a - b,
  );
  const requested = Number(query.period);
  const period = periods.includes(requested)
    ? requested
    : periods.includes(league.currentMatchupPeriod)
      ? league.currentMatchupPeriod
      : (periods.at(-1) ?? 1);

  return (
    <LeagueFrame
      league={league}
      active="scoreboard"
      missedSeasons={parseMissedSeasons(query.missed)}
    >
      <div className="sb-page">
        <Scoreboard
          leagueId={league.id}
          leagueName={league.name}
          espnLeagueId={league.dataSource === "sample" ? null : league.espnLeagueId}
          season={league.season}
          scoringType={league.scoringType}
          scoringItems={scoringItems}
          teams={league.teams.map((team) => ({
            espnTeamId: team.espnTeamId,
            name: team.name,
            abbrev: team.abbrev,
            ownerName: team.ownerName,
            logoUrl: team.logoUrl,
            wins: team.wins,
            losses: team.losses,
            ties: team.ties,
            percentage: team.percentage,
            pointsFor: team.pointsFor,
            seasonPoints: team.seasonPoints,
            rankCalculatedFinal: team.rankCalculatedFinal,
          }))}
          matchups={league.matchups.map((matchup) => ({
            espnMatchupId: matchup.espnMatchupId,
            matchupPeriodId: matchup.matchupPeriodId,
            winner: matchup.winner,
            playoffTierType: matchup.playoffTierType,
            homeTeamEspnId: matchup.homeTeamEspnId,
            awayTeamEspnId: matchup.awayTeamEspnId,
            homeTotalPoints: matchup.homeTotalPoints,
            awayTotalPoints: matchup.awayTotalPoints,
            homeCategoryWins: matchup.homeCategoryWins,
            homeCategoryLosses: matchup.homeCategoryLosses,
            homeCategoryTies: matchup.homeCategoryTies,
            awayCategoryWins: matchup.awayCategoryWins,
            awayCategoryLosses: matchup.awayCategoryLosses,
            awayCategoryTies: matchup.awayCategoryTies,
            homeScoreByStat: matchup.homeScoreByStat,
            awayScoreByStat: matchup.awayScoreByStat,
            homePointsByPeriod: matchup.homePointsByPeriod,
            awayPointsByPeriod: matchup.awayPointsByPeriod,
          }))}
          periods={periods}
          period={period}
          scoringPeriodDates={league.scoringPeriodDates}
          titleLevel="h1"
        />
      </div>
    </LeagueFrame>
  );
}
