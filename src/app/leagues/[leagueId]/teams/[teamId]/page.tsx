import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LeagueFrame } from "@/components/league-frame";
import { RosterTable } from "@/components/roster-table";
import { loadLeague } from "@/lib/league-page";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ leagueId: string; teamId: string }>;
}): Promise<Metadata> {
  const { leagueId, teamId } = await params;
  const { league } = await loadLeague(leagueId);
  const team = league.teams.find((entry) => entry.espnTeamId === Number(teamId));
  return { title: team ? team.name : league.name };
}

export default async function TeamPage({
  params,
}: {
  params: Promise<{ leagueId: string; teamId: string }>;
}) {
  const { leagueId, teamId } = await params;
  const { league, scoringItems, hasCredentials } = await loadLeague(leagueId);
  const team = league.teams.find((entry) => entry.espnTeamId === Number(teamId));
  if (!team) notFound();

  return (
    <LeagueFrame league={league} active="league" hasCredentials={hasCredentials}>
      <RosterTable leagueId={league.id} team={team} scoringItems={scoringItems} />
    </LeagueFrame>
  );
}
