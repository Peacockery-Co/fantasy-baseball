"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { awardTitle, categoryAward, type SeasonRow } from "@/lib/archive";
import {
  careerPercentage,
  careerRecordParts,
  defaultCareerSortDirection,
  sortCareerRows,
  statSortKey,
  type CareerSort,
  type CareerSortKey,
} from "@/lib/career-sort";
import { formatStatValue, statLabel } from "@/lib/espn/format";
import type { ScoringItem } from "@/lib/espn/types";
import { formatGamesBack, formatPercentage } from "@/lib/present";
import { isShadedRow } from "@/lib/row-band";

const SEASON_AWARDS = [
  { key: "leagueChampionship" as const, src: "/icons/trophy.svg", label: "League Championships" },
  { key: "regularSeasonTitle" as const, src: "/icons/medal.svg", label: "Regular Season Winner" },
  { key: "playoffAppearance" as const, src: "/icons/boxing-glove.svg", label: "Playoff Appearances" },
];

const RECORD_COLUMNS: { key: CareerSortKey; label: string; title: string }[] = [
  { key: "wins", label: "W", title: "Wins" },
  { key: "losses", label: "L", title: "Losses" },
  { key: "ties", label: "T", title: "Ties" },
  { key: "pct", label: "PCT", title: "Winning percentage" },
  { key: "gb", label: "GB", title: "Games back" },
  { key: "pf", label: "PF", title: "Points for" },
  { key: "pa", label: "PA", title: "Points against" },
  { key: "streak", label: "STRK", title: "Streak" },
];

function TeamLink({ row, children }: { row: SeasonRow; children: string }) {
  return <Link href={`/leagues/${row.leagueId}/teams/${row.espnTeamId}`}>{children}</Link>;
}

function finishRank(place: string): string {
  const value = Number.parseInt(place, 10);
  return Number.isFinite(value) ? String(value) : "—";
}

function countText(value: number | null): string {
  return value == null ? "—" : String(value);
}

function percentText(row: SeasonRow): string {
  const value = careerPercentage(row);
  return value == null ? "—" : formatPercentage(value);
}

function pointsText(value: number | undefined): string {
  return value == null || !Number.isFinite(value) ? "—" : value.toFixed(1);
}

function gamesBackText(value: number | undefined): string {
  return value == null || !Number.isFinite(value) ? "—" : formatGamesBack(value);
}

function AwardIcons({ row }: { row: SeasonRow }) {
  const awards = SEASON_AWARDS.filter((award) => row[award.key]);
  if (awards.length === 0) {
    return (
      <>
        <span className="career-dash" aria-hidden="true">
          —
        </span>
        <span className="sr-only">None</span>
      </>
    );
  }
  return (
    <span className="history-awards">
      {awards.map((award) => (
        <img
          key={award.key}
          className="history-award"
          src={award.src}
          alt={award.label}
          title={award.label}
          width={16}
          height={16}
        />
      ))}
    </span>
  );
}

function sortName(title: string, direction: CareerSort["direction"] | null): string {
  if (direction === "asc") return `${title}, sorted ascending. Activate to sort descending.`;
  if (direction === "desc") return `${title}, sorted descending. Activate to sort ascending.`;
  return `Sort by ${title}`;
}

function SortMark() {
  return (
    <svg className="sort-mark" width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
      <path
        d="M1.5 3.1 4 5.4 6.5 3.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SortHeader({
  label,
  title,
  sortKey,
  sort,
  className,
  reverse = false,
  onSort,
}: {
  label: string;
  title: string;
  sortKey: CareerSortKey;
  sort: CareerSort | null;
  className?: string;
  reverse?: boolean;
  onSort: (key: CareerSortKey) => void;
}) {
  const direction = sort?.key === sortKey ? sort.direction : null;
  const name = reverse ? `${title}, lower is better` : title;
  return (
    <th
      className={className}
      scope="col"
      aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
    >
      <button type="button" className="col-sort" aria-label={sortName(name, direction)} onClick={() => onSort(sortKey)}>
        <span className="stat-head" aria-hidden="true">
          {label === title ? label : <abbr title={title}>{label}</abbr>}
          {reverse ? <span className="reverse-mark">↓</span> : null}
        </span>
        <SortMark />
      </button>
    </th>
  );
}

export function CareerTable({
  rows,
  categories,
  showSeason,
  caption,
}: {
  rows: SeasonRow[];
  categories: ScoringItem[];
  showSeason: boolean;
  caption: string;
}) {
  const [sort, setSort] = useState<CareerSort | null>(null);
  const reverseStatIds = useMemo(
    () => new Set(categories.filter((item) => item.isReverseItem).map((item) => item.statId)),
    [categories],
  );
  const activeSort =
    sort &&
    (sort.key !== "season" || showSeason) &&
    (!sort.key.startsWith("stat:") || categories.some((item) => statSortKey(item.statId) === sort.key))
      ? sort
      : null;
  const ordered = useMemo(() => (activeSort ? sortCareerRows(rows, activeSort) : rows), [rows, activeSort]);
  const seasonCount = useMemo(() => new Set(ordered.map((row) => row.season)).size, [ordered]);

  function onSort(key: CareerSortKey) {
    setSort((current) => {
      const initial = defaultCareerSortDirection(key, reverseStatIds);
      if (!current || current.key !== key) return { key, direction: initial };
      return { key, direction: current.direction === "asc" ? "desc" : "asc" };
    });
  }

  return (
    <div className="career-scroll table-scroll">
      <table className="grid career-grid">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <SortHeader label="Manager" title="Manager" sortKey="manager" sort={activeSort} className="manager" onSort={onSort} />
            <SortHeader label="Awards" title="Awards" sortKey="awards" sort={activeSort} onSort={onSort} />
            {showSeason ? (
              <SortHeader label="Season" title="Season" sortKey="season" sort={activeSort} className="num" onSort={onSort} />
            ) : null}
            <SortHeader label="RK" title="Rank" sortKey="rank" sort={activeSort} className="num" onSort={onSort} />
            {RECORD_COLUMNS.map((column) => (
              <SortHeader
                key={column.key}
                label={column.label}
                title={column.title}
                sortKey={column.key}
                sort={activeSort}
                className="num"
                onSort={onSort}
              />
            ))}
            {categories.map((item, index) => {
              const award = awardTitle(item.statId);
              const label = statLabel(item.statId);
              return (
                <SortHeader
                  key={item.statId}
                  label={label}
                  title={award ?? label}
                  sortKey={statSortKey(item.statId)}
                  sort={activeSort}
                  className={`num${index === 0 ? " cat-start" : ""}`}
                  reverse={item.isReverseItem}
                  onSort={onSort}
                />
              );
            })}
          </tr>
        </thead>
        <tbody>
          {ordered.map((row, index) => {
            const record = careerRecordParts(row);
            const numbers: Record<string, string> = {
              wins: countText(record.wins),
              losses: countText(record.losses),
              ties: countText(record.ties),
              pct: percentText(row),
              gb: gamesBackText(row.gamesBack),
              pf: pointsText(row.pointsFor),
              pa: pointsText(row.pointsAgainst),
              streak: row.streak?.trim() ? row.streak : "—",
            };
            const shade = isShadedRow(index, showSeason ? row.season : null, showSeason ? seasonCount : 1);
            return (
              <tr key={`${row.season}-${row.espnTeamId}`} className={shade ? "shade" : undefined}>
                <th className="manager" scope="row">
                  <TeamLink row={row}>{row.ownerName}</TeamLink>
                </th>
                <td className="awards">
                  <AwardIcons row={row} />
                </td>
                {showSeason ? <td className="num">{row.season}</td> : null}
                <td className="num">{row.standing ?? finishRank(row.place)}</td>
                {RECORD_COLUMNS.map((column) => (
                  <td key={column.key} className="num">
                    {numbers[column.key]}
                  </td>
                ))}
                {categories.map((item, index) => {
                  const award = categoryAward(row, item.statId);
                  const raw = row.valuesByStat?.[String(item.statId)];
                  const text = raw === undefined ? (award?.mark ?? "—") : formatStatValue(item.statId, raw);
                  return (
                    <td
                      key={item.statId}
                      className={`num${award ? " won" : ""}${index === 0 ? " cat-start" : ""}`}
                      title={award?.name}
                    >
                      {text}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
