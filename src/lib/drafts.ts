export const DRAFT_TABS = ["day", "board"] as const;

export type DraftTab = (typeof DRAFT_TABS)[number];

export const DRAFT_TAB_LABEL: Record<DraftTab, string> = {
  day: "Draft Day",
  board: "Draft Board",
};

const HOST = "https://fantasybaseballersanonymous.weebly.com";

export type DraftFile = {
  name: string;
  href: string;
  size: string;
  kind: "PDF" | "Spreadsheet";
};

export type DraftBoard = {
  season: number;
  caption: string;
  note?: string;
  image: string;
  file?: DraftFile;
};

function asset(path: string): string {
  return `${HOST}${path}`;
}

function sheet(name: string, size: string): DraftFile {
  return { name, href: asset(`/uploads/9/9/5/0/99503152/${name}`), size, kind: "Spreadsheet" };
}

/** Annual draft boards published on the league site, newest season last. */
export const draftBoards: DraftBoard[] = [
  {
    season: 2013,
    caption: "2013 inaugural draft board — Busch Stadium, St. Louis, MO",
    image: asset("/uploads/9/9/5/0/99503152/published/draftboard2013.jpg?1485727887"),
  },
  {
    season: 2014,
    caption: "2014 draft board — Kauffman Stadium, Kansas City, MO",
    image: asset("/uploads/9/9/5/0/99503152/published/draftboard2014.jpg?1485727965"),
  },
  {
    season: 2015,
    caption: "2015 draft board — U.S. Cellular Field, Chicago, IL",
    image: asset("/uploads/9/9/5/0/99503152/published/draftboard2015.jpg?1485728060"),
  },
  {
    season: 2016,
    caption: "2016 draft board — Chase Field, Phoenix, AZ",
    image: asset("/uploads/9/9/5/0/99503152/published/draftboard2016.jpg?1545411173"),
  },
  {
    season: 2017,
    caption: "2017 draft board — Progressive Field, Cleveland, OH",
    note: "Use the attached file for the official draft results.",
    image: asset("/uploads/9/9/5/0/99503152/editor/clevelanddraftboard.jpg?1491231104"),
    file: {
      name: "fba_2017_completed_draft_board.pdf",
      href: asset("/uploads/9/9/5/0/99503152/fba_2017_completed_draft_board.pdf"),
      size: "547 kb",
      kind: "PDF",
    },
  },
  {
    season: 2018,
    caption: "2018 draft board — Minute Maid Park, Houston, TX",
    image: asset("/uploads/9/9/5/0/99503152/published/img-4660.jpg?1545411083"),
    file: sheet("2018_draft_tracker.xlsx", "27 kb"),
  },
  {
    season: 2019,
    caption: "2019 draft board — SunTrust Park, Atlanta, GA",
    image: asset("/uploads/9/9/5/0/99503152/img-5422_orig.jpg"),
    file: sheet("fba-2019-draftboard-complete.xlsx", "27 kb"),
  },
  {
    season: 2021,
    caption: "2021 draft board — Globe Life Field, Arlington, TX",
    image: asset("/uploads/9/9/5/0/99503152/img-7155_orig.jpg"),
    file: sheet("2021draftboard_fba_complete.xlsx", "27 kb"),
  },
  {
    season: 2022,
    caption: "2022 draft board — video conference",
    image: asset("/uploads/9/9/5/0/99503152/published/2022draftboard.png?1668893941"),
    file: sheet("fba-draft-board-2022_-_complete.xlsx", "33 kb"),
  },
  {
    season: 2023,
    caption: "2023 draft board — Tropicana Field, Tampa, FL",
    image: asset("/uploads/9/9/5/0/99503152/capture_orig.png"),
    file: sheet("2023draftboard_fba_postdraft.xlsx", "38 kb"),
  },
  {
    season: 2024,
    caption: "2024 draft board — PNC Park, Pittsburgh, PA",
    image: asset("/uploads/9/9/5/0/99503152/published/2024db.png?1729014713"),
    file: sheet("2024draftboard_fba_fulldraft.xlsx", "50 kb"),
  },
  {
    season: 2025,
    caption: "2025 draft board — Target Field, Minneapolis, MN",
    image: asset("/uploads/9/9/5/0/99503152/screenshot-2025-03-26-143823_orig.png"),
    file: sheet("2025draftboard_fba_postdraft_complete.xlsx", "51 kb"),
  },
  {
    season: 2026,
    caption: "2026 draft board — Coors Field, Denver, CO",
    image: asset("/uploads/9/9/5/0/99503152/screenshot-2026-06-08-141249_orig.png"),
    file: sheet("2026draftboard_fba_postdraft.xlsx", "52 kb"),
  },
];

type SearchValue = string | string[] | undefined;

function first(value: SearchValue): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() ?? "";
}

export function parseDraftQuery(raw: Record<string, SearchValue>): DraftTab {
  return first(raw.tab) === "day" ? "day" : "board";
}

export function draftTabHref(tab: DraftTab): string {
  return tab === "board" ? "/drafts" : `/drafts?tab=${tab}`;
}

export function latestDraftSeason(): number {
  return Math.max(...draftBoards.map((board) => board.season));
}

/** Missing or unknown seasons fall back to the latest published board. */
export function parseDraftSeason(raw: Record<string, SearchValue>): number {
  const latest = latestDraftSeason();
  const year = Number(first(raw.season));
  return draftBoards.some((board) => board.season === year) ? year : latest;
}

export function draftBoardHref(season: number): string {
  return season === latestDraftSeason() ? "/drafts" : `/drafts?season=${season}`;
}
