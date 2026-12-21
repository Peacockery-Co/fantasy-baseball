import type { Metadata } from "next";
import { DraftDay } from "@/components/draft-day";
import { DraftBoardPanel } from "@/components/draft-panels";
import { DraftTabs } from "@/components/draft-tabs";
import { loadBoardExplorer } from "@/lib/draft-store";
import { DRAFT_TAB_LABEL, parseDraftQuery, parseDraftSeason } from "@/lib/drafts";

const DESCRIPTIONS = {
  day: "Where the league has held the draft, with photos from each draft day.",
  board: "Season draft board, with keepers and traded picks.",
} as const;

type Search = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const tab = parseDraftQuery(await searchParams);
  return {
    title: DRAFT_TAB_LABEL[tab],
    description: DESCRIPTIONS[tab],
  };
}

export default async function DraftsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const query = await searchParams;
  const tab = parseDraftQuery(query);
  const season = parseDraftSeason(query);
  const explorer = tab === "board" ? await loadBoardExplorer(season) : undefined;

  return (
    <main className={tab === "day" ? "page-container drafts-board drafts-day" : "page-container drafts-board"}>
      <div className="page-container-inner">
        <h1 className="sr-only">{DRAFT_TAB_LABEL[tab]}</h1>
        <div className="archive-card">
          <div className="archive-top">
            <DraftTabs tab={tab} />
          </div>
          <div id="draft-panel" role="tabpanel" aria-labelledby={`draft-tab-${tab}`} className="draft-panel">
            {tab === "board" ? <DraftBoardPanel season={season} explorer={explorer} /> : <DraftDay />}
          </div>
        </div>
      </div>
    </main>
  );
}
