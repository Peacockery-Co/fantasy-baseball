import type { Metadata } from "next";
import { LeagueArchive } from "@/components/league-archive";
import { ARCHIVE_TAB_LABEL, parseArchiveQuery, withCurrentSeason } from "@/lib/archive-query";
import { loadDirectory } from "@/lib/load-directory";

const DESCRIPTIONS = {
  records: "Career standings and category totals, with season awards marked on the winning numbers.",
  history: "Single-season and weekly matchup records for Fantasy Baseballers Anonymous.",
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
  return <LeagueArchive query={query} directory={directory} />;
}
