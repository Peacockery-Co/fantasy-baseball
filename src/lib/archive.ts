import type { ArchiveCategory, ArchiveQuery, ArchiveShow } from "./archive-query";
import { leagueAwards } from "./league-awards";
import { leagueRecordSections, type LeagueRecord, type LeagueRecordSection } from "./league-records";
import type { DirectoryEntry, DirectorySeasonLine } from "./team-directory";

type RecordSpan = "season" | "weekly";
type RecordCategory = Exclude<ArchiveCategory, "all">;

const SECTION_KIND: Record<string, { span: RecordSpan; category: RecordCategory | "split" }> = {
  "single-season-matchup": { span: "season", category: "matchup" },
  "single-season-hitting": { span: "season", category: "hitting" },
  "single-season-pitching": { span: "season", category: "pitching" },
  "player-rater": { span: "season", category: "players" },
  weekly: { span: "weekly", category: "split" },
};

export type SeasonRow = DirectorySeasonLine & { ownerName: string };

export type HistoryGroup = {
  id: string;
  title: string;
  detail: string;
  rows: SeasonRow[];
};

function chosen(value: string, selected: string) {
  return selected === "all" || value === selected;
}

function seasonChosen(season: number, query: ArchiveQuery) {
  return query.season === "all" || String(season) === query.season;
}

/** Weekly rows mix hitting and pitching. Pitching is every mark that is not a hitting line. */
function weeklyCategory(category: string): "hitting" | "pitching" {
  return /run|rbi|stolen|on-base|slugging/i.test(category) ? "hitting" : "pitching";
}

function recordCategory(sectionId: string, record: LeagueRecord): RecordCategory | null {
  const kind = SECTION_KIND[sectionId];
  if (!kind) return null;
  if (kind.category === "split") return weeklyCategory(record.category);
  return kind.category;
}

function rowMatches(record: LeagueRecord, query: ArchiveQuery) {
  return (
    seasonChosen(record.season, query) &&
    chosen(record.manager, query.manager) &&
    chosen(record.team, query.team)
  );
}

export function showCareerTotals(query: ArchiveQuery) {
  return (query.span === "all" || query.span === "career") && query.category === "all" && query.season === "all";
}

export function showCareerSeason(query: ArchiveQuery) {
  return query.span === "career" && query.category === "all" && query.season !== "all";
}

export function recordSectionsFor(query: ArchiveQuery): LeagueRecordSection[] {
  if (query.span === "career") return [];

  return leagueRecordSections.flatMap((section) => {
    const kind = SECTION_KIND[section.id];
    if (kind) {
      if (query.span !== "all" && kind.span !== query.span) return [];
    } else if (query.span !== "all" && query.span !== "season") {
      return [];
    }

    const records = section.records.filter((record) => {
      if (query.category !== "all" && recordCategory(section.id, record) !== query.category) return false;
      return rowMatches(record, query);
    });
    if (records.length === 0) return [];
    return [{ ...section, records }];
  });
}

function placeRank(place: string): number {
  const value = Number.parseInt(place, 10);
  return Number.isFinite(value) ? value : 999;
}

function seasonRows(
  entries: DirectoryEntry[],
  query: ArchiveQuery,
  include: (line: DirectorySeasonLine) => boolean,
): SeasonRow[] {
  const rows: SeasonRow[] = [];
  for (const entry of entries) {
    if (!chosen(entry.ownerName, query.manager)) continue;
    for (const season of entry.seasons) {
      if (!seasonChosen(season.season, query)) continue;
      if (!chosen(season.teamName, query.team)) continue;
      if (!include(season)) continue;
      rows.push({ ...season, ownerName: entry.ownerName });
    }
  }
  return rows;
}

export function careerEntriesFor(entries: DirectoryEntry[], query: ArchiveQuery): DirectoryEntry[] {
  return entries.filter((entry) => {
    if (!chosen(entry.ownerName, query.manager)) return false;
    if (query.team === "all") return true;
    return entry.teamName === query.team || entry.seasons.some((season) => season.teamName === query.team);
  });
}

export function careerSeasonRows(entries: DirectoryEntry[], query: ArchiveQuery): SeasonRow[] {
  return seasonRows(entries, query, () => true).sort(
    (a, b) => placeRank(a.place) - placeRank(b.place) || a.ownerName.localeCompare(b.ownerName),
  );
}

function resultChosen(line: DirectorySeasonLine, show: ArchiveShow) {
  if (show === "champions") return line.leagueChampionship;
  if (show === "playoffs") return line.playoffAppearance;
  if (show === "regular") return line.regularSeasonTitle;
  return true;
}

function standingRank(row: SeasonRow): number {
  return row.standing ?? placeRank(row.place);
}

/** Career lists every result. Winners keeps one result type, defaulting to champions. */
function rowsShow(query: ArchiveQuery): ArchiveShow {
  if (query.tab !== "winners") return "all";
  return query.show === "all" ? "champions" : query.show;
}

/** One standings row per team-season, in league-table order. */
export function careerRowsFor(entries: DirectoryEntry[], query: ArchiveQuery): SeasonRow[] {
  const rows = historyGroupsFor(entries, { ...query, show: rowsShow(query) }).flatMap((group) => group.rows);
  if (query.group === "manager") {
    return [...rows].sort(
      (a, b) => a.ownerName.localeCompare(b.ownerName) || b.season - a.season || standingRank(a) - standingRank(b),
    );
  }
  return [...rows].sort(
    (a, b) => b.season - a.season || standingRank(a) - standingRank(b) || a.ownerName.localeCompare(b.ownerName),
  );
}

export function historyGroupsFor(entries: DirectoryEntry[], query: ArchiveQuery): HistoryGroup[] {
  const rows = seasonRows(entries, query, (line) => resultChosen(line, query.show));
  if (query.group === "manager") {
    return entries
      .map((entry) => {
        const mine = rows
          .filter((row) => entry.seasons.some((season) => season.season === row.season && season.espnTeamId === row.espnTeamId))
          .sort((a, b) => b.season - a.season);
        return {
          id: entry.id,
          title: entry.ownerName,
          detail: `${mine.length} ${mine.length === 1 ? "season" : "seasons"}`,
          rows: mine,
        };
      })
      .filter((group) => group.rows.length > 0)
      .sort((a, b) => a.title.localeCompare(b.title));
  }

  const bySeason = new Map<number, SeasonRow[]>();
  for (const row of rows) {
    const group = bySeason.get(row.season) ?? [];
    group.push(row);
    bySeason.set(row.season, group);
  }
  return [...bySeason.keys()]
    .sort((a, b) => b - a)
    .map((season) => {
      const seasonRowsForYear = (bySeason.get(season) ?? []).sort(
        (a, b) => placeRank(a.place) - placeRank(b.place) || a.ownerName.localeCompare(b.ownerName),
      );
      return {
        id: String(season),
        title: String(season),
        detail: `${seasonRowsForYear.length} ${seasonRowsForYear.length === 1 ? "team" : "teams"}`,
        rows: seasonRowsForYear,
      };
    });
}

export function filterChoices(entries: DirectoryEntry[]) {
  const seasons = new Set<number>();
  const managers = new Set<string>();
  const teams = new Set<string>();

  for (const section of leagueRecordSections) {
    for (const record of section.records) {
      seasons.add(record.season);
      if (record.manager) managers.add(record.manager);
      if (record.team) teams.add(record.team);
    }
  }
  for (const award of leagueAwards) {
    for (const winner of award.winners) {
      seasons.add(winner.season);
      if (winner.manager) managers.add(winner.manager);
    }
  }
  for (const entry of entries) {
    if (entry.ownerName) managers.add(entry.ownerName);
    if (entry.teamName) teams.add(entry.teamName);
    for (const season of entry.seasons) {
      seasons.add(season.season);
      if (season.teamName) teams.add(season.teamName);
    }
  }

  return {
    seasons: [...seasons].sort((a, b) => b - a),
    managers: [...managers].sort((a, b) => a.localeCompare(b)),
    teams: [...teams].sort((a, b) => a.localeCompare(b)),
  };
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export type CategoryAward = { name: string; mark: string };

const categoryAwards = new Map<string, Map<number, CategoryAward>>();

for (const award of leagueAwards) {
  for (const winner of award.winners) {
    for (const name of [winner.manager, winner.team]) {
      const normalized = normalizeName(name);
      if (!normalized) continue;
      const key = `${winner.season}|${normalized}`;
      const marks = categoryAwards.get(key) ?? new Map<number, CategoryAward>();
      marks.set(award.statId, { name: award.name, mark: winner.mark });
      categoryAwards.set(key, marks);
    }
  }
}

/** Published category award for this manager or team in a season, if they won it. */
export function categoryAward(
  row: { season: number; ownerName: string; teamName: string },
  statId: number,
): CategoryAward | null {
  return (
    categoryAwards.get(`${row.season}|${normalizeName(row.ownerName)}`)?.get(statId) ??
    categoryAwards.get(`${row.season}|${normalizeName(row.teamName)}`)?.get(statId) ??
    null
  );
}

export function awardTitle(statId: number): string | null {
  return leagueAwards.find((award) => award.statId === statId)?.name ?? null;
}
