"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatStatValue, statLabel, usesCategoryScores } from "@/lib/espn/format";
import {
  formatMatchupPeriodLabel,
  readScoringPeriodDates,
  scoringPeriodIdsFromMatchup,
} from "@/lib/espn/scoring-period-dates";
import type { ScoringItem } from "@/lib/espn/types";
import { standingPlace, type StandingTeam } from "@/lib/my-team-view";
import { formatRecord, scoreMap } from "@/lib/present";
import { scoreCategoryPeriod, type CategoryLine } from "@/lib/scoreboard-scoring";
import { teamLogoSrc } from "@/lib/team-logo";
import { PeriodSelect } from "./period-select";
import { TeamLogo } from "./team-logo";

interface ScoreboardTeam extends StandingTeam {
  name: string;
  abbrev: string;
  ownerName: string;
  logoUrl?: string | null;
  losses: number;
  ties: number;
}

interface ScoreboardMatchup {
  espnMatchupId: number;
  matchupPeriodId: number;
  winner: string;
  playoffTierType: string | null;
  homeTeamEspnId: number;
  awayTeamEspnId: number | null;
  homeTotalPoints: number;
  awayTotalPoints: number;
  homeCategoryWins: number;
  homeCategoryLosses: number;
  homeCategoryTies: number;
  awayCategoryWins: number;
  awayCategoryLosses: number;
  awayCategoryTies: number;
  homeScoreByStat: unknown;
  awayScoreByStat: unknown;
  homePointsByPeriod: unknown;
  awayPointsByPeriod: unknown;
}

const BATTING_ORDER = [20, 5, 21, 23, 17, 9, 2, 1, 0, 10, 18, 6, 3, 4, 8, 24, 27, 16, 32];
const PITCHING_ORDER = [48, 63, 53, 57, 47, 41, 54, 60, 83, 82, 45, 37, 39, 34, 33, 49, 55, 59, 71];

type StatGroup = { id: string; label: string; items: ScoringItem[] };

function byDisplayOrder(items: ScoringItem[], order: number[]): ScoringItem[] {
  return [...items].sort((a, b) => {
    const aRank = order.indexOf(a.statId);
    const bRank = order.indexOf(b.statId);
    return (aRank === -1 ? order.length + a.statId : aRank) - (bRank === -1 ? order.length + b.statId : bRank);
  });
}

function statGroups(items: ScoringItem[]): StatGroup[] {
  const batting = items.filter((item) => BATTING_ORDER.includes(item.statId));
  const pitching = items.filter((item) => PITCHING_ORDER.includes(item.statId));
  const known = new Set([...BATTING_ORDER, ...PITCHING_ORDER]);
  const other = items.filter((item) => !known.has(item.statId));
  return [
    { id: "batting", label: "Batting", items: byDisplayOrder(batting, BATTING_ORDER) },
    { id: "pitching", label: "Pitching", items: byDisplayOrder(pitching, PITCHING_ORDER) },
    { id: "other", label: "Other", items: other },
  ].filter((group) => group.items.length > 0);
}

function scoreboardStat(statId: number, value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (statId === 9 || statId === 17) {
    const fixed = value.toFixed(4);
    return value < 1 ? fixed.replace(/^0/, "") : fixed;
  }
  if (statId === 41 || statId === 47) return value.toFixed(3);
  return formatStatValue(statId, value);
}

function ordinal(place: number): string {
  const mod100 = place % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${place}th`;
  switch (place % 10) {
    case 1:
      return `${place}st`;
    case 2:
      return `${place}nd`;
    case 3:
      return `${place}rd`;
    default:
      return `${place}th`;
  }
}

function categoryScore(wins: number, losses: number, ties: number): string {
  return `${wins}-${losses}-${ties}`;
}

function pointsText(value: number): string {
  return value.toFixed(1);
}

function tierLabel(value: string | null): string | null {
  if (!value || value === "NONE") return null;
  const words = value.toLowerCase().split("_").filter(Boolean);
  if (words.length === 0) return null;
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

function espnBoxScoreUrl(leagueId: number, season: number, teamId: number, period: number): string {
  const url = new URL("https://fantasy.espn.com/baseball/boxscore");
  url.searchParams.set("leagueId", String(leagueId));
  url.searchParams.set("seasonId", String(season));
  url.searchParams.set("teamId", String(teamId));
  url.searchParams.set("matchupPeriodId", String(period));
  return url.toString();
}

function scoreMapNumbers(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "number") out[key] = entry;
  }
  return out;
}

export function Scoreboard({
  leagueId,
  leagueName,
  espnLeagueId = null,
  season,
  scoringType,
  scoringItems,
  teams,
  matchups,
  periods,
  period,
  scoringPeriodDates = {},
  title = "Scoreboard",
  showPeriodSelect = true,
  titleLevel = "h2",
}: {
  leagueId: string;
  leagueName: string;
  espnLeagueId?: number | null;
  season: number;
  scoringType: string;
  scoringItems: ScoringItem[];
  teams: ScoreboardTeam[];
  matchups: ScoreboardMatchup[];
  periods: number[];
  period: number;
  scoringPeriodDates?: unknown;
  title?: string;
  showPeriodSelect?: boolean;
  titleLevel?: "h1" | "h2";
}) {
  const Title = titleLevel;
  const [selectedPeriod, setSelectedPeriod] = useState(period);
  const byId = new Map(teams.map((team) => [team.espnTeamId, team]));
  const visible = matchups.filter((matchup) => matchup.matchupPeriodId === selectedPeriod);

  useEffect(() => {
    setSelectedPeriod(period);
  }, [period]);

  useEffect(() => {
    function onPopState() {
      const requested = Number(new URLSearchParams(window.location.search).get("period"));
      if (periods.includes(requested)) setSelectedPeriod(requested);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [periods]);

  function changePeriod(next: number) {
    setSelectedPeriod(next);
    const url = new URL(window.location.href);
    url.searchParams.set("period", String(next));
    window.history.pushState({ period: next }, "", url);
  }
  const categories = usesCategoryScores(scoringType);
  const groups = statGroups(scoringItems);
  const dates = readScoringPeriodDates(scoringPeriodDates);
  const periodOptions = periods.map((id) => ({
    id,
    label: formatMatchupPeriodLabel(
      id,
      matchups
        .filter((matchup) => matchup.matchupPeriodId === id)
        .flatMap((matchup) => scoringPeriodIdsFromMatchup(matchup)),
      dates,
    ),
  }));
  const periodScore = scoreCategoryPeriod(
    matchups
      .filter((matchup) => matchup.matchupPeriodId === selectedPeriod)
      .flatMap((matchup) => {
        const lines: CategoryLine[] = [
          { teamId: matchup.homeTeamEspnId, scores: scoreMap(matchup.homeScoreByStat) },
        ];
        if (matchup.awayTeamEspnId != null) {
          lines.push({ teamId: matchup.awayTeamEspnId, scores: scoreMap(matchup.awayScoreByStat) });
        }
        return lines;
      }),
    scoringItems,
  );
  let previousTier: string | null = null;

  return (
    <div className="sb">
      <div className="sb-bar" aria-hidden="true" />
      <header className="sb-head">
        <div className="sb-title-row">
          <div className="sb-title">
            <Title>{title}</Title>
            <p className="sb-league">{leagueName}</p>
          </div>
          {showPeriodSelect && periodOptions.length > 0 ? (
            <PeriodSelect periods={periodOptions} value={selectedPeriod} onPeriodChange={changePeriod} />
          ) : null}
        </div>
        {categories && scoringItems.length > 0 ? (
          <p className="sb-key">
            {periodScore.possible} possible points per matchup.{" "}
            <span className="sb-h2h-win">Bold numbers</span> beat your head-to-head opponent,{" "}
            <span className="sb-h2h-loss">muted numbers</span> lost the matchup, and{" "}
            <span className="sb-overall-label">blue cells</span> finished in the top four overall.
          </p>
        ) : null}
      </header>
      {visible.length === 0 ? (
        <section className="panel empty-panel">
          <p>ESPN did not return matchups for this period.</p>
        </section>
      ) : (
        <div className="sb-list">
          {visible.map((matchup) => {
            const tier = tierLabel(matchup.playoffTierType);
            const showTier = tier !== null && tier !== previousTier;
            previousTier = tier;
            const home = byId.get(matchup.homeTeamEspnId);
            const away = matchup.awayTeamEspnId ? byId.get(matchup.awayTeamEspnId) : undefined;
            const heading = matchupHeading(away, home);
            const awayRecord = away ? periodScore.record(away.espnTeamId) : null;
            const homeRecord = home ? periodScore.record(home.espnTeamId) : null;
            const compared = categories && awayRecord != null && homeRecord != null;
            const awayWon =
              compared && awayRecord && homeRecord ? awayRecord.wins > homeRecord.wins : matchup.winner === "AWAY";
            const homeWon =
              compared && awayRecord && homeRecord ? homeRecord.wins > awayRecord.wins : matchup.winner === "HOME";
            return (
              <div key={matchup.espnMatchupId} className="sb-block">
                {showTier ? <p className="sb-tier">{tier}</p> : null}
                <article className={espnLeagueId != null ? "sb-row has-box" : "sb-row"} aria-labelledby={`sb-${matchup.espnMatchupId}`}>
                  <h2 id={`sb-${matchup.espnMatchupId}`} className="sr-only">
                    {heading}
                  </h2>
                  <div className="sb-teams">
                    <TeamSide
                      leagueId={leagueId}
                      team={away}
                      teams={teams}
                      scoringType={scoringType}
                      score={
                        categories && awayRecord
                          ? categoryScore(awayRecord.wins, awayRecord.losses, awayRecord.ties)
                          : pointsText(matchup.awayTotalPoints)
                      }
                      won={awayWon}
                      lost={homeWon}
                      bye={!away}
                    />
                    <TeamSide
                      leagueId={leagueId}
                      team={home}
                      teams={teams}
                      scoringType={scoringType}
                      score={
                        categories && homeRecord
                          ? categoryScore(homeRecord.wins, homeRecord.losses, homeRecord.ties)
                          : pointsText(matchup.homeTotalPoints)
                      }
                      won={homeWon}
                      lost={awayWon}
                    />
                  </div>
                  {categories && groups.length > 0 ? (
                    <CategoryTable
                      groups={groups}
                      away={away}
                      home={home}
                      awayScores={scoreMap(matchup.awayScoreByStat)}
                      homeScores={scoreMap(matchup.homeScoreByStat)}
                      leaguePoint={periodScore.leaguePoint}
                      caption={heading}
                    />
                  ) : (
                    <DayStrip
                      home={scoreMapNumbers(matchup.homePointsByPeriod)}
                      away={scoreMapNumbers(matchup.awayPointsByPeriod)}
                    />
                  )}
                  {espnLeagueId != null && home ? (
                    <div className="sb-box">
                      <a
                        className="sb-box-link"
                        href={espnBoxScoreUrl(espnLeagueId, season, home.espnTeamId, matchup.matchupPeriodId)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Box Score
                        <span className="sr-only"> for {heading} on ESPN, opens in a new tab</span>
                      </a>
                    </div>
                  ) : null}
                </article>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function matchupHeading(away: ScoreboardTeam | undefined, home: ScoreboardTeam | undefined): string {
  const awayName = away?.name ?? "Bye";
  const homeName = home?.name ?? "Bye";
  return `${awayName} versus ${homeName}`;
}

function TeamSide({
  leagueId,
  team,
  teams,
  scoringType,
  score,
  won,
  lost = false,
  bye = false,
}: {
  leagueId: string;
  team: ScoreboardTeam | undefined;
  teams: ScoreboardTeam[];
  scoringType: string;
  score: string;
  won: boolean;
  lost?: boolean;
  bye?: boolean;
}) {
  if (!team || bye) {
    return (
      <div className="sb-side">
        <span className="sb-avatar sb-avatar-bye" aria-hidden="true">
          —
        </span>
        <span className="sb-id">
          <span className="sb-team-name">Bye</span>
        </span>
        <span className="sb-score" />
        <span className="sb-caret is-empty" aria-hidden="true" />
    </div>
  );
}
  const place = standingPlace(teams, team.espnTeamId, scoringType);
  const record = formatRecord(team.wins, team.losses, team.ties);
  const meta = place ? `(${record}, ${ordinal(place)})` : `(${record})`;
  const abbrev = team.abbrev.trim() || team.name.slice(0, 3).toUpperCase();
  const tone = won ? " is-winner" : lost ? " is-loser" : "";
  return (
    <div className={`sb-side${tone}`}>
      <TeamLogo
        src={teamLogoSrc(leagueId, team.espnTeamId, team.logoUrl)}
        fallback={abbrev.slice(0, 4)}
        longFallback={abbrev.length > 3}
      />
      <span className="sb-id">
        <Link className="sb-team-name" href={`/leagues/${leagueId}/teams/${team.espnTeamId}`} title={team.name}>
          {team.name}
        </Link>
        <span className="sb-team-meta">{meta}</span>
      </span>
      <span className={won ? "sb-score is-winner" : lost ? "sb-score is-loser" : "sb-score"}>
        <b>
          {score}
          {won ? <span className="sr-only">, won</span> : null}
        </b>
      </span>
      {won ? (
        // The Figma caret is a 7×15 SVG; next/image is unnecessary for this static mark.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="sb-caret" src="/icons/scoreboard-caret.svg" alt="" width={7} height={15} />
      ) : (
        <span className="sb-caret is-empty" aria-hidden="true" />
      )}
    </div>
  );
}

function CategoryTable({
  groups,
  away,
  home,
  awayScores,
  homeScores,
  leaguePoint,
  caption,
}: {
  groups: StatGroup[];
  away: ScoreboardTeam | undefined;
  home: ScoreboardTeam | undefined;
  awayScores: ReturnType<typeof scoreMap>;
  homeScores: ReturnType<typeof scoreMap>;
  leaguePoint: (teamId: number, statId: number) => boolean;
  caption: string;
}) {
  const sides = [away, home].filter((team): team is ScoreboardTeam => Boolean(team));
  const scoreFor = (team: ScoreboardTeam | undefined) => (team && team === away ? awayScores : homeScores);
  return (
    <div className="sb-stats">
      <table className="sb-table">
        <caption className="sr-only">{caption} category results</caption>
        <thead>
          <tr>
            <th className="sb-team-col sb-group" aria-hidden="true" />
            {groups.map((group, index) => (
              <th
                key={group.id}
                className={[
                  "sb-group",
                  index > 0 ? "sb-split" : "",
                  index < groups.length - 1 ? "sb-split-end" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                colSpan={group.items.length}
              >
                {group.label}
              </th>
            ))}
          </tr>
          <tr>
            <th className="sb-team-col" scope="col">
              <span className="sr-only">Team</span>
            </th>
            {groups.map((group, groupIndex) =>
              group.items.map((item, itemIndex) => (
                <th
                  key={item.statId}
                  className={
                    [
                      groupIndex > 0 && itemIndex === 0 ? "sb-split" : "",
                      groupIndex < groups.length - 1 && itemIndex === group.items.length - 1 ? "sb-split-end" : "",
                    ]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  scope="col"
                >
                  {statLabel(item.statId)}
                </th>
              )),
            )}
          </tr>
        </thead>
        <tbody>
          {sides.map((team) => {
            const scores = scoreFor(team);
            return (
              <tr key={team.espnTeamId}>
                <th scope="row">{team.abbrev.trim() || "—"}</th>
                {groups.map((group, groupIndex) =>
                  group.items.map((item, itemIndex) => {
                    const stat = scores[String(item.statId)];
                    const ineligible = stat?.ineligible === true;
                    const ranked = Boolean(stat) && !ineligible && Number.isFinite(stat?.score);
                    const h2hWin = stat?.result === "WIN" && !ineligible;
                    const h2hLoss = stat?.result === "LOSS" && !ineligible;
                    const topFour = ranked && leaguePoint(team.espnTeamId, item.statId);
                    return (
                      <td
                        key={item.statId}
                        className={
                          [
                            groupIndex > 0 && itemIndex === 0 ? "sb-split" : "",
                            groupIndex < groups.length - 1 && itemIndex === group.items.length - 1
                              ? "sb-split-end"
                              : "",
                            ineligible ? "sb-ineligible" : "",
                          ]
                            .filter(Boolean)
                            .join(" ") || undefined
                        }
                      >
                        <span
                          className={
                            [
                              "sb-cell",
                              h2hWin ? "sb-h2h-win" : "",
                              h2hLoss ? "sb-h2h-loss" : "",
                              topFour ? "sb-overall-win" : "",
                            ]
                              .filter(Boolean)
                              .join(" ")
                          }
                        >
                          {stat ? scoreboardStat(item.statId, stat.score) : "—"}
                        </span>
                        {h2hWin ? <span className="sr-only">, won head-to-head</span> : null}
                        {h2hLoss ? <span className="sr-only">, lost head-to-head</span> : null}
                        {stat?.result === "TIE" && !ineligible ? <span className="sr-only">, tied head-to-head</span> : null}
                        {ranked ? (
                          <span className="sr-only">
                            {topFour ? ", top four in the league" : ", outside the top four"}
                          </span>
                        ) : null}
                        {ineligible ? <span className="sr-only">, ineligible</span> : null}
                      </td>
                    );
                  }),
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function DayStrip({ home, away }: { home: Record<string, number>; away: Record<string, number> }) {
  const days = [...new Set([...Object.keys(home), ...Object.keys(away)])].sort((a, b) => Number(a) - Number(b));
  if (days.length === 0) return <div className="sb-stats" />;
  return (
    <div className="sb-stats">
      <div className="sb-days">
        {days.map((day) => (
          <span key={day}>
            <small>SP {day}</small>
            {(away[day] ?? 0).toFixed(1)}–{(home[day] ?? 0).toFixed(1)}
          </span>
        ))}
      </div>
    </div>
  );
}
