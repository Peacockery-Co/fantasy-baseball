import type { Metadata } from "next";
import { LeagueFrame } from "@/components/league-frame";
import { Standings } from "@/components/standings";
import { loadLeague } from "@/lib/league-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ leagueId: string }>;
}): Promise<Metadata> {
  const { leagueId } = await params;
  const { league } = await loadLeague(leagueId);
  return { title: league.name };
}

export default async function LeagueHomePage({
  params,
}: {
  params: Promise<{ leagueId: string }>;
}) {
  const { leagueId } = await params;
  const { league, scoringItems, divisions, hasCredentials } = await loadLeague(leagueId);

  return (
    <LeagueFrame league={league} active="league" hasCredentials={hasCredentials}>
      <Standings
        leagueId={league.id}
        teams={league.teams}
        scoringType={league.scoringType}
        scoringItems={scoringItems}
        divisions={divisions}
      />
    </LeagueFrame>
  );
}
