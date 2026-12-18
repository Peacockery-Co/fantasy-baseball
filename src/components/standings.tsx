import Link from "next/link";
import { TeamChip } from "@/components/team-chip";
import { formatStatValue, rankTeams, scoringTypeLabel, standingPoints, statLabel } from "@/lib/espn/format";
import type { ScoringItem } from "@/lib/espn/types";
import { badgeColor, formatGamesBack, formatPercentage, numericMap, teamNameAbbrev } from "@/lib/present";

export interface StandingTeam {
  espnTeamId: number;
  name: string;
  abbrev: string;
  ownerName: string;
  divisionId: number | null;
  divisionName: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  percentage: number;
  gamesBack: number;
  streak: string;
  seasonPoints: number;
  rankCalculatedFinal: number | null;
  valuesByStat: unknown;
}

export function Standings({
  leagueId,
  teams,
  scoringType,
  scoringItems,
  divisions,
}: {
  leagueId: string;
  teams: StandingTeam[];
  scoringType: string;
  scoringItems: ScoringItem[];
  divisions: { id: number; name: string }[];
}) {
  const rotoLike = scoringType === "ROTO" || scoringType === "POINTS";
  const showCategories = scoringType === "H2H_CATEGORY" || scoringType === "H2H_MOST_CATEGORIES" || scoringType === "ROTO";
  const groups =
    divisions.length > 1
      ? [
          { name: "Overall", teams: rankTeams(teams, scoringType) },
          ...divisions.map((division) => ({
            name: division.name,
            teams: rankTeams(
              teams.filter((team) => team.divisionId === division.id),
              scoringType,
            ),
          })),
        ]
      : [{ name: "Standings", teams: rankTeams(teams, scoringType) }];

  return (
    <div className="stack">
      {groups.map((group) => (
        <section key={group.name} className="panel">
          <header className="panel-header">
            <h2>{group.name}</h2>
            <p>{scoringTypeLabel(scoringType)}</p>
          </header>
          <div className="table-scroll">
            <table className="grid">
              <caption className="sr-only">{group.name} standings</caption>
              <thead>
                <tr>
                  <th className="num">RK</th>
                  <th>Team</th>
                  {rotoLike ? <th className="num">PTS</th> : null}
                  <th className="num">W</th>
                  <th className="num">L</th>
                  <th className="num">T</th>
                  <th className="num">PCT</th>
                  <th className="num">GB</th>
                  <th className="num">PF</th>
                  <th className="num">PA</th>
                  <th className="num">STRK</th>
                </tr>
              </thead>
              <tbody>
                {group.teams.map((team, index) => (
                  <tr key={team.espnTeamId}>
                    <td className="num">{index + 1}</td>
                    <td>
                      <Link href={`/leagues/${leagueId}/teams/${team.espnTeamId}`} className="team-cell">
                        <span className="badge" style={{ background: badgeColor(team.espnTeamId) }}>
                          {teamNameAbbrev(team.name)}
                        </span>
                        <span>
                          <strong>{team.name}</strong>
                          <small>{team.ownerName}</small>
                        </span>
                      </Link>
                    </td>
                    {rotoLike ? <td className="num">{standingPoints(team, scoringType).toFixed(1)}</td> : null}
                    <td className="num">{team.wins}</td>
                    <td className="num">{team.losses}</td>
                    <td className="num">{team.ties}</td>
                    <td className="num">{formatPercentage(team.percentage)}</td>
                    <td className="num">{formatGamesBack(team.gamesBack)}</td>
                    <td className="num">{team.pointsFor.toFixed(1)}</td>
                    <td className="num">{team.pointsAgainst.toFixed(1)}</td>
                    <td className="num">{team.streak}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {showCategories && scoringItems.length > 0 ? (
        <section className="panel">
          <header className="panel-header">
            <h2>Season categories</h2>
            <p>Totals ESPN returned for each scoring category.</p>
          </header>
          <div className="table-scroll">
            <table className="grid compact">
              <caption className="sr-only">Season category totals</caption>
              <thead>
                <tr>
                  <th>Team</th>
                  {scoringItems.map((item) => (
                    <th key={item.statId} className="num">
                      <span className="stat-head">
                        {statLabel(item.statId)}
                        {item.isReverseItem ? <span className="reverse-mark">↓</span> : null}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rankTeams(teams, scoringType).map((team) => {
                  const stats = numericMap(team.valuesByStat);
                  return (
                    <tr key={team.espnTeamId}>
                      <td>
                        <TeamChip
                          name={team.name}
                          teamId={team.espnTeamId}
                          href={`/leagues/${leagueId}/teams/${team.espnTeamId}`}
                        />
                      </td>
                      {scoringItems.map((item) => (
                        <td key={item.statId} className="num">
                          {stats[String(item.statId)] === undefined
                            ? "—"
                            : formatStatValue(item.statId, stats[String(item.statId)])}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
