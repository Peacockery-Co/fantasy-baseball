import type { Metadata } from "next";
import { LeagueArchive } from "@/components/league-archive";
import { LeagueTrades } from "@/components/league-trades";
import { ARCHIVE_TAB_LABEL, parseArchiveQuery, withCurrentSeason } from "@/lib/archive-query";
import { loadDirectory } from "@/lib/load-directory";

const DESCRIPTIONS = {
  home: "Managers, teams, and career records for the league.",
  records: "Career standings and category totals, with season awards marked on the winning numbers.",
  awards: "Single-season records, weekly matchup records, and season awards across every season.",
  winners: "Champions, playoff teams, and regular season winners across every stored season.",
  trades: "Completed trades for every team, read from ESPN.",
} as const;

type Search = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const query = parseArchiveQuery(await searchParams);
  return {
    title: ARCHIVE_TAB_LABEL[query.tab],
    description: DESCRIPTIONS[query.tab],
  };
}

export default async function RecordsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const directory = await loadDirectory();
  const query = withCurrentSeason(parseArchiveQuery(await searchParams), directory?.season ?? null);
  const trades = query.tab === "trades" ? <LeagueTrades query={query} directory={directory} /> : null;
  return <LeagueArchive query={query} directory={directory} trades={trades} />;
}
