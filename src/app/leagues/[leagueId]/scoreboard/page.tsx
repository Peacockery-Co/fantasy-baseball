import type { Metadata } from "next";
import { LeagueFrame } from "@/components/league-frame";
import { Scoreboard } from "@/components/scoreboard";
import { loadLeague } from "@/lib/league-page";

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
  searchParams: Promise<{ period?: string }>;
}) {
  const { leagueId } = await params;
  const query = await searchParams;
  const { league, scoringItems, hasCredentials } = await loadLeague(leagueId);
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
    <LeagueFrame league={league} active="scoreboard" hasCredentials={hasCredentials}>
      <Scoreboard
        leagueId={league.id}
        scoringType={league.scoringType}
        scoringItems={scoringItems}
        teams={league.teams}
        matchups={league.matchups}
        periods={periods}
        period={period}
      />
    </LeagueFrame>
  );
}
