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

function missedSeasons(value: string | undefined): number[] {
  if (!value) return [];
  const years = value.split(",").map((year) => Number(year));
  if (
    years.length === 0 ||
    years.some((year) => !Number.isInteger(year) || year < 2001 || year > 2100)
  ) {
    return [];
  }
  return years;
}

export default async function LeagueHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ leagueId: string }>;
  searchParams: Promise<{ missed?: string }>;
}) {
  const { leagueId } = await params;
  const query = await searchParams;
  const { league, scoringItems, divisions, hasCredentials } = await loadLeague(leagueId);

  return (
    <LeagueFrame
      league={league}
      active="league"
      hasCredentials={hasCredentials}
      missedSeasons={missedSeasons(query.missed)}
    >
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
