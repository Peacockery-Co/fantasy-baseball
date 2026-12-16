import { leagueAwards, type LeagueAwardId } from "./league-awards";

export const ARCHIVE_TABS = ["records", "history"] as const;

export type ArchiveTab = (typeof ARCHIVE_TABS)[number];

export const ARCHIVE_TAB_LABEL: Record<ArchiveTab, string> = {
  records: "Career",
  history: "History",
};

const SPANS = ["all", "season", "weekly", "career"] as const;
const CATEGORIES = ["all", "matchup", "hitting", "pitching", "players"] as const;
const AWARDS = ["all", ...leagueAwards.map((award) => award.id)] as const;
const ORDERS = ["season", "manager"] as const;
const GROUPS = ["season", "manager"] as const;
const SHOWS = ["all", "champions", "playoffs", "regular"] as const;

export type ArchiveSpan = (typeof SPANS)[number];
export type ArchiveCategory = (typeof CATEGORIES)[number];
export type ArchiveAward = "all" | LeagueAwardId;
export type ArchiveOrder = (typeof ORDERS)[number];
export type ArchiveGroup = (typeof GROUPS)[number];
export type ArchiveShow = (typeof SHOWS)[number];

export type ArchiveQuery = {
  tab: ArchiveTab;
  span: ArchiveSpan;
  category: ArchiveCategory;
  award: ArchiveAward;
  order: ArchiveOrder;
  group: ArchiveGroup;
  show: ArchiveShow;
  season: string;
  /** True when the address omitted a season, so each tab can use its own default. */
  seasonDefault: boolean;
  manager: string;
  team: string;
};

export const DEFAULT_ARCHIVE_QUERY: ArchiveQuery = {
  tab: "records",
  span: "all",
  category: "all",
  award: "all",
  order: "season",
  group: "season",
  show: "all",
  season: "all",
  seasonDefault: false,
  manager: "all",
  team: "all",
};

export const SPAN_OPTIONS = [
  { value: "all", label: "All records" },
  { value: "season", label: "Single season" },
  { value: "weekly", label: "Weekly" },
  { value: "career", label: "Career" },
] as const;

export const CATEGORY_OPTIONS = [
  { value: "all", label: "All categories" },
  { value: "matchup", label: "Matchup" },
  { value: "hitting", label: "Hitting" },
  { value: "pitching", label: "Pitching" },
  { value: "players", label: "Players" },
] as const;

export const AWARD_OPTIONS = [
  { value: "all", label: "All Awards" },
  ...leagueAwards.map((award) => ({ value: award.id, label: award.name })),
];

export const ORDER_OPTIONS = [
  { value: "season", label: "By season" },
  { value: "manager", label: "By manager" },
] as const;

export const GROUP_OPTIONS = [
  { value: "season", label: "By season" },
  { value: "manager", label: "By manager" },
] as const;

export const SHOW_OPTIONS = [
  { value: "all", label: "All Results" },
  { value: "champions", label: "Champions" },
  { value: "playoffs", label: "Playoff teams" },
  { value: "regular", label: "Regular-season winners" },
] as const;

type SearchValue = string | string[] | undefined;

function first(value: SearchValue): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() ?? "";
}

function pick<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function parseArchiveQuery(raw: Record<string, SearchValue>): ArchiveQuery {
  const season = first(raw.season);
  return {
    tab: first(raw.tab) === "awards" ? "records" : pick(first(raw.tab), ARCHIVE_TABS, "records"),
    span: pick(first(raw.span), SPANS, "all"),
    category: pick(first(raw.category), CATEGORIES, "all"),
    award: pick(first(raw.award), AWARDS, "all"),
    order: pick(first(raw.order), ORDERS, "season"),
    group: pick(first(raw.group), GROUPS, "season"),
    show: pick(first(raw.show), SHOWS, "all"),
    season: season || "current",
    seasonDefault: !season,
    manager: first(raw.manager) || "all",
    team: first(raw.team) || "all",
  };
}

/**
 * A missing season follows the tab: Career uses the newest stored season,
 * and History uses every season. An explicit `all` or year is left alone.
 */
export function withCurrentSeason(query: ArchiveQuery, currentSeason: number | null): ArchiveQuery {
  if (query.season !== "current") return query;
  if (query.tab === "history" || currentSeason == null) return { ...query, season: "all" };
  return { ...query, season: String(currentSeason) };
}

/** Tab links keep the shared season, manager, and team filters. */
export function archiveTabHref(tab: ArchiveTab, query: ArchiveQuery): string {
  const params = new URLSearchParams();
  if (tab !== "records") params.set("tab", tab);
  if (!query.seasonDefault) {
    if (query.season === "all") params.set("season", "all");
    else if (query.season !== "current") params.set("season", query.season);
  }
  if (query.manager !== "all") params.set("manager", query.manager);
  if (query.team !== "all") params.set("team", query.team);
  const value = params.toString();
  return value ? `/records?${value}` : "/records";
}

export function archiveQueryKey(query: ArchiveQuery): string {
  return [
    query.tab,
    query.span,
    query.category,
    query.award,
    query.order,
    query.group,
    query.show,
    query.season,
    query.seasonDefault ? "default" : "chosen",
    query.manager,
    query.team,
  ].join("|");
}
