import Link from "next/link";
import { formatStatValue, statLabel } from "@/lib/espn/format";
import type { ScoringItem } from "@/lib/espn/types";
import { badgeColor, formatRecord, scoreMap } from "@/lib/present";
import { PeriodSelect } from "./period-select";

interface ScoreboardTeam {
  espnTeamId: number;
  name: string;
  abbrev: string;
  ownerName: string;
  wins: number;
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

function pointsText(value: number): string {
  return value.toFixed(1);
}

function categoryText(wins: number, losses: number, ties: number): string {
  if (wins === 0 && losses === 0 && ties === 0) return "—";
  return formatRecord(wins, losses, ties);
}

export function Scoreboard({
  leagueId,
  scoringType,
  scoringItems,
  teams,
  matchups,
  periods,
  period,
  title = "Scoreboard",
  description = "Head-to-head results for each matchup period.",
  showPeriodSelect = true,
}: {
  leagueId: string;
  scoringType: string;
  scoringItems: ScoringItem[];
  teams: ScoreboardTeam[];
  matchups: ScoreboardMatchup[];
  periods: number[];
  period: number;
  title?: string;
  description?: string;
  showPeriodSelect?: boolean;
}) {
  const byId = new Map(teams.map((team) => [team.espnTeamId, team]));
  const visible = matchups.filter((matchup) => matchup.matchupPeriodId === period);
  const pointsLeague = scoringType === "H2H_POINTS" || scoringType === "POINTS";
  const showCategories =
    scoringType === "H2H_CATEGORY" || scoringType === "H2H_MOST_CATEGORIES" || scoringType === "ROTO";

  return (
    <div className="stack">
      <div className="scoreboard-toolbar">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        {showPeriodSelect && periods.length > 0 ? <PeriodSelect periods={periods} value={period} /> : null}
      </div>
      {visible.length === 0 ? (
        <section className="panel empty-panel">
          <p>ESPN did not return matchups for this period.</p>
        </section>
      ) : (
        <div className="matchup-grid">
          {visible.map((matchup) => {
            const home = byId.get(matchup.homeTeamEspnId);
            const away = matchup.awayTeamEspnId ? byId.get(matchup.awayTeamEspnId) : undefined;
            const homeScores = scoreMap(matchup.homeScoreByStat);
            const awayScores = scoreMap(matchup.awayScoreByStat);
            const playoff =
              matchup.playoffTierType && matchup.playoffTierType !== "NONE"
                ? matchup.playoffTierType.replaceAll("_", " ")
                : null;
            return (
              <article key={matchup.espnMatchupId} className="matchup">
                {playoff ? <p className="playoff-flag">{playoff}</p> : null}
                <TeamLine
                  leagueId={leagueId}
                  team={away}
                  label="Away"
                  score={
                    pointsLeague
                      ? pointsText(matchup.awayTotalPoints)
                      : categoryText(
                          matchup.awayCategoryWins,
                          matchup.awayCategoryLosses,
                          matchup.awayCategoryTies,
                        )
                  }
                  won={matchup.winner === "AWAY"}
                  undecided={matchup.winner === "UNDECIDED"}
                />
                <TeamLine
                  leagueId={leagueId}
                  team={home}
                  label="Home"
                  score={
                    pointsLeague
                      ? pointsText(matchup.homeTotalPoints)
                      : categoryText(
                          matchup.homeCategoryWins,
                          matchup.homeCategoryLosses,
                          matchup.homeCategoryTies,
                        )
                  }
                  won={matchup.winner === "HOME"}
                  undecided={matchup.winner === "UNDECIDED"}
                />
                {showCategories && scoringItems.length > 0 ? (
                  <table className="cat-table">
                    <caption className="sr-only">
                      Category results for matchup {matchup.espnMatchupId}
                    </caption>
                    <thead>
                      <tr>
                        <th>Away</th>
                        <th>Stat</th>
                        <th>Home</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scoringItems.map((item) => {
                        const key = String(item.statId);
                        const awayStat = awayScores[key];
                        const homeStat = homeScores[key];
                        return (
                          <tr key={item.statId}>
                            <td className={resultClass(awayStat?.result)}>
                              {awayStat ? formatStatValue(item.statId, awayStat.score) : "—"}
                            </td>
                            <td className="stat-name">
                              {statLabel(item.statId)}
                              {item.isReverseItem ? <span className="reverse-mark">↓</span> : null}
                            </td>
                            <td className={resultClass(homeStat?.result)}>
                              {homeStat ? formatStatValue(item.statId, homeStat.score) : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : null}
                {pointsLeague ? (
                  <DayStrip
                    home={scoreMapNumbers(matchup.homePointsByPeriod)}
                    away={scoreMapNumbers(matchup.awayPointsByPeriod)}
                  />
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function resultClass(result: string | null | undefined): string {
  if (result === "WIN") return "cat-win";
  if (result === "LOSS") return "cat-loss";
  if (result === "TIE") return "cat-tie";
  return "cat-plain";
}

function scoreMapNumbers(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "number") out[key] = entry;
  }
  return out;
}

function DayStrip({ home, away }: { home: Record<string, number>; away: Record<string, number> }) {
  const days = [...new Set([...Object.keys(home), ...Object.keys(away)])].sort(
    (a, b) => Number(a) - Number(b),
  );
  if (days.length === 0) return null;
  return (
    <div className="day-strip">
      {days.map((day) => (
        <span key={day}>
          <small>SP {day}</small>
          {(away[day] ?? 0).toFixed(1)}–{(home[day] ?? 0).toFixed(1)}
        </span>
      ))}
    </div>
  );
}

function TeamLine({
  leagueId,
  team,
  label,
  score,
  won,
  undecided,
}: {
  leagueId: string;
  team: ScoreboardTeam | undefined;
  label: string;
  score: string;
  won: boolean;
  undecided: boolean;
}) {
  if (!team) {
    return (
      <div className="team-line bye">
        <span>{label}</span>
        <strong>Bye</strong>
        <b>{undecided ? "—" : score}</b>
      </div>
    );
  }
  return (
    <div className={won ? "team-line winner" : "team-line"}>
      <span className="badge" style={{ background: badgeColor(team.espnTeamId) }}>
        {team.abbrev}
      </span>
      <span>
        <Link href={`/leagues/${leagueId}/teams/${team.espnTeamId}`}>
          <strong>{team.name}</strong>
        </Link>
        <small>
          {label} · {formatRecord(team.wins, team.losses, team.ties)} · {team.ownerName}
        </small>
      </span>
      <b>{score}</b>
    </div>
  );
}
