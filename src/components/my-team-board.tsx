import Link from "next/link";
import {
  BATTING_COLUMNS,
  PITCHING_COLUMNS,
  battingCells,
  pitchingCells,
  playerMeta,
  type LastMatchupView,
  type RosterPlayer,
  type ScheduleRow,
} from "@/lib/my-team-view";
import { PlayerName } from "@/components/player-headshot";
import { badgeColor } from "@/lib/present";

function Badge({ teamId, abbrev }: { teamId: number; abbrev: string }) {
  return (
    <span className="badge" style={{ background: badgeColor(teamId) }} aria-hidden="true">
      {abbrev}
    </span>
  );
}

export function MyTeamHeader({
  teamId,
  abbrev,
  name,
  record,
  place,
  leagueName,
  leagueHref,
  ownerName,
  waiver,
}: {
  teamId: number;
  abbrev: string;
  name: string;
  record: string;
  place: string | null;
  leagueName: string;
  leagueHref: string;
  ownerName: string;
  waiver: string | null;
}) {
  return (
    <header className="mt-header">
      <span className="badge badge-lg" style={{ background: badgeColor(teamId) }} aria-hidden="true">
        {abbrev}
      </span>
      <div>
        <div className="mt-name">
          <h1>{name}</h1>
          <p className="mt-record">{record}</p>
          {place ? <p className="mt-place">{place}</p> : null}
        </div>
        <p className="mt-meta">
          <Link href={leagueHref}>{leagueName}</Link>
          <span aria-hidden="true"> | </span>
          <span>{ownerName}</span>
        </p>
        {waiver ? <p className="mt-links">{waiver}</p> : null}
      </div>
      <a className="mt-settings" href="#trades">
        Trades
      </a>
    </header>
  );
}

export function LastMatchup({ matchup }: { matchup: LastMatchupView | null }) {
  return (
    <section className="mt-last" aria-labelledby="mt-last-heading">
      <h2 id="mt-last-heading">Last matchup</h2>
      {matchup == null || matchup.sides.length === 0 ? (
        <p className="empty-copy">No matchup is stored for this team.</p>
      ) : (
        <div className="mt-last-box">
          <ul className="mt-last-list">
            {matchup.sides.map((side) => (
              <li key={side.espnTeamId} className={side.won ? "is-winner" : undefined}>
                {side.href ? (
                  <Link className="mt-side" href={side.href}>
                    <Badge teamId={side.espnTeamId} abbrev={side.abbrev} />
                    <span>{side.name}</span>
                  </Link>
                ) : (
                  <span className="mt-side">
                    <Badge teamId={side.espnTeamId} abbrev={side.abbrev} />
                    <span>{side.name}</span>
                  </span>
                )}
                <span className="mt-score">
                  {side.score}
                  {side.won ? <span className="sr-only">, won</span> : null}
                </span>
                {side.won ? <span className="mt-won-mark" aria-hidden="true" /> : <span className="mt-won-gap" aria-hidden="true" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function LineupBar({ period, espnHref }: { period: string; espnHref: string }) {
  return (
    <div className="mt-bar">
      <p className="mt-lineup">
        <span className="mt-set">Set lineup</span>
        <span className="mt-period">{period}</span>
      </p>
      <a href={espnHref} target="_blank" rel="noreferrer">
        Edit lineup on ESPN
      </a>
    </div>
  );
}

function StatTable({
  title,
  detail,
  columns,
  players,
  cells,
}: {
  title: string;
  detail: string;
  columns: readonly { key: string; label: string }[];
  players: RosterPlayer[];
  cells: (stats: Record<string, number>) => string[];
}) {
  if (players.length === 0) return null;
  return (
    <div className="table-scroll">
      <table className="grid mt-grid">
        <caption className="sr-only">
          {title}, {detail}
        </caption>
        <thead>
          <tr className="mt-group">
            <th scope="colgroup" colSpan={2}>
              {title}
            </th>
            <th scope="colgroup" colSpan={columns.length}>
              {detail}
            </th>
          </tr>
          <tr>
            <th scope="col">Slot</th>
            <th scope="col">Player</th>
            {columns.map((column) => (
              <th key={column.key} scope="col" className="num">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {players.map((player) => (
            <tr key={player.espnPlayerId}>
              <td>
                <span className="slot">{player.slotLabel}</span>
              </td>
              <th scope="row">
                <PlayerName playerId={player.espnPlayerId} name={player.fullName} detail={playerMeta(player)} />
              </th>
              {cells(player.seasonStats).map((value, index) => (
                <td key={columns[index].key} className="num">
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RosterStats({
  season,
  batters,
  pitchers,
}: {
  season: number;
  batters: RosterPlayer[];
  pitchers: RosterPlayer[];
}) {
  if (batters.length === 0 && pitchers.length === 0) {
    return <p className="empty-copy">ESPN did not return a roster for this team.</p>;
  }
  return (
    <div className="mt-stats">
      <StatTable
        title="Batters"
        detail={`${season} season batting`}
        columns={BATTING_COLUMNS}
        players={batters}
        cells={battingCells}
      />
      <StatTable
        title="Pitchers"
        detail={`${season} season pitching`}
        columns={PITCHING_COLUMNS}
        players={pitchers}
        cells={pitchingCells}
      />
    </div>
  );
}

export function TeamSchedule({ rows }: { rows: ScheduleRow[] }) {
  if (rows.length === 0) return <p className="empty-copy">No matchups are stored for this team.</p>;
  return (
    <div className="table-scroll">
      <table className="grid">
        <caption className="sr-only">Schedule</caption>
        <thead>
          <tr>
            <th scope="col">Week</th>
            <th scope="col">Opponent</th>
            <th scope="col">Result</th>
            <th scope="col" className="num">
              Score
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.period}>
              <td>{row.period}</td>
              <td>
                {row.opponentHref ? <Link href={row.opponentHref}>{row.opponentName}</Link> : row.opponentName}
              </td>
              <td>{row.result}</td>
              <td className="num">{row.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TeamEligibility({ players }: { players: RosterPlayer[] }) {
  if (players.length === 0) return <p className="empty-copy">ESPN did not return a roster for this team.</p>;
  return (
    <div className="table-scroll">
      <table className="grid">
        <caption className="sr-only">Eligible positions</caption>
        <thead>
          <tr>
            <th scope="col">Slot</th>
            <th scope="col">Player</th>
            <th scope="col">Eligible</th>
          </tr>
        </thead>
        <tbody>
          {players.map((player) => (
            <tr key={player.espnPlayerId}>
              <td>
                <span className="slot">{player.slotLabel}</span>
              </td>
              <th scope="row">
                <PlayerName playerId={player.espnPlayerId} name={player.fullName} />
              </th>
              <td>{playerMeta(player)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
