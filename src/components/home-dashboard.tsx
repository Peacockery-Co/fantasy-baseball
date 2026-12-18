import Link from "next/link";
import type { BoardMatchup, BoardSide, BoardTeam, HomeBoard } from "@/lib/home-board";
import { badgeColor } from "@/lib/present";

function Badge({ teamId, abbrev }: { teamId: number; abbrev: string }) {
  return (
    <span className="badge" style={{ background: badgeColor(teamId) }} aria-hidden="true">
      {abbrev}
    </span>
  );
}

function RecordPills({ wins, losses, ties }: { wins: number; losses: number; ties: number }) {
  return (
    <span className="record-pills">
      <span className="record-pill record-pill-win">
        <span aria-hidden="true">W </span>
        <span className="sr-only">Wins </span>
        {wins}
      </span>
      <span className="record-pill record-pill-loss">
        <span aria-hidden="true">L </span>
        <span className="sr-only">Losses </span>
        {losses}
      </span>
      <span className="record-pill record-pill-tie">
        <span aria-hidden="true">T </span>
        <span className="sr-only">Ties </span>
        {ties}
      </span>
    </span>
  );
}

function MyTeam({ board }: { board: HomeBoard }) {
  const team = board.myTeam;
  return (
    <section className="widget" aria-labelledby="dash-my-team">
      <div className="widget-head">
        <h2 id="dash-my-team">My team</h2>
      </div>
      {team.state === "guest" ? (
        <div className="dash-my-copy">
          <p>Sign in to pin your team, record, and roster here.</p>
          <Link className="history-link" href="/sign-in">
            Sign in →
          </Link>
        </div>
      ) : team.state === "missing" ? (
        <div className="dash-my-copy">
          <p>Your team is not in the latest sync.</p>
          <Link className="history-link" href="/me">
            My team →
          </Link>
        </div>
      ) : (
        <div className="dash-my">
          <div className="dash-my-id">
            <Badge teamId={team.espnTeamId} abbrev={team.abbrev} />
            <div>
              <p className="dash-my-name">
                <Link href={team.href}>{team.name}</Link>
              </p>
              <p className="dash-my-owner">{team.ownerName}</p>
              <p className="dash-my-rate">{team.winRate}% win rate</p>
            </div>
          </div>
          <RecordPills wins={team.wins} losses={team.losses} ties={team.ties} />
          <Link className="history-link" href={team.href}>
            View roster →
          </Link>
        </div>
      )}
    </section>
  );
}

const LEAGUE_CONSTITUTION = "https://drive.google.com/file/d/1_HZ85SMX91FRkGz6E4fBc1GFmdlNUDQc/view";

function QuickLinks({ board }: { board: HomeBoard }) {
  const links: { href: string; label: string; external?: boolean }[] = [
    { href: `/records?tab=records&season=${board.season}`, label: "Standings" },
    { href: `/leagues/${board.leagueId}/scoreboard`, label: "Scoreboard" },
    { href: "/records", label: "Managers" },
    { href: "/drafts", label: "Drafts" },
    { href: "/records?tab=awards", label: "Awards" },
    { href: "/records?tab=trades", label: "Trades" },
    { href: LEAGUE_CONSTITUTION, label: "League Constitution", external: true },
  ];
  return (
    <nav className="widget" aria-labelledby="dash-links">
      <div className="widget-head">
        <h2 id="dash-links">Quick links</h2>
      </div>
      <ul className="dash-links">
        {links.map((link) => (
          <li key={link.href}>
            {link.external ? (
              <a href={link.href}>
                {link.label}
                <span aria-hidden="true">›</span>
              </a>
            ) : (
              <Link href={link.href}>
                {link.label}
                <span aria-hidden="true">›</span>
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

function SideLink({ side, mine }: { side: BoardSide; mine: boolean }) {
  const className = ["dash-side-link", side.won ? "is-winner" : "", mine ? "is-mine" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <Link className={className} href={side.href}>
      <Badge teamId={side.espnTeamId} abbrev={side.abbrev} />
      <span className="dash-match-name">{side.name}</span>
      <span className="dash-match-score">
        {side.score}
        {side.won ? <span className="sr-only">, won</span> : null}
      </span>
    </Link>
  );
}

function Matchup({ matchup, mineId }: { matchup: BoardMatchup; mineId: number | null }) {
  return (
    <li className="dash-match">
      <SideLink side={matchup.home} mine={matchup.home.espnTeamId === mineId} />
      {matchup.away ? (
        <SideLink side={matchup.away} mine={matchup.away.espnTeamId === mineId} />
      ) : (
        <p className="dash-bye">Bye</p>
      )}
    </li>
  );
}

function Week({ board }: { board: HomeBoard }) {
  const mineId = board.myTeam.state === "ready" ? board.myTeam.espnTeamId : null;
  return (
    <section className="widget" aria-labelledby="dash-week">
      <div className="widget-head">
        <h2 id="dash-week">{board.weekLabel}</h2>
        <Link className="widget-more" href={`/leagues/${board.leagueId}/scoreboard`}>
          Full scoreboard
        </Link>
      </div>
      {board.matchups.length === 0 ? (
        <p className="dash-empty">No matchups are stored for this week.</p>
      ) : (
        <ul className="dash-matchups">
          {board.matchups.map((matchup) => (
            <Matchup key={matchup.id} matchup={matchup} mineId={mineId} />
          ))}
        </ul>
      )}
    </section>
  );
}

const TROPHIES: Record<number, string> = {
  1: "/trophies/first.png",
  2: "/trophies/second.png",
  3: "/trophies/third.png",
};

function Finishers({ board }: { board: HomeBoard }) {
  const finishers = board.finishers;
  if (!finishers) return null;
  const title = finishers.kind === "final" ? `${finishers.season} top finishers` : `${finishers.season} leaders`;
  return (
    <section className="widget" aria-labelledby="dash-finishers">
      <div className="widget-head">
        <h2 id="dash-finishers">{title}</h2>
        <Link className="widget-more" href="/records?tab=winners">
          All winners
        </Link>
      </div>
      <ol className="podium">
        {finishers.places.map((place) => (
          <li key={place.espnTeamId} className={`rank-${place.place}`}>
            <Link href={place.href}>
              {TROPHIES[place.place] ? (
                <img className="place-trophy" src={TROPHIES[place.place]} alt="" />
              ) : (
                <span className="place-mark">{place.place}</span>
              )}
              <span className="place-label">{place.label}</span>
              <span className="podium-name">{place.teamName}</span>
              <span className="podium-owner">{place.ownerName}</span>
              <span className="podium-record">{place.record}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function StandingsTable({ board }: { board: HomeBoard }) {
  const mineId = board.myTeam.state === "ready" ? board.myTeam.espnTeamId : null;
  const points = board.standingsKind === "points";
  return (
    <section className="widget" aria-labelledby="dash-standings">
      <div className="widget-head">
        <h2 id="dash-standings">{board.season}{board.finalStandings ? " final standings" : " standings"}</h2>
        <Link className="widget-more" href={`/records?tab=records&season=${board.season}`}>
          Full standings
        </Link>
      </div>
      {board.standings.length === 0 ? (
        <p className="dash-empty">No teams are stored for this season.</p>
      ) : (
        <div className="dash-table-scroll">
          <table className="dash-table">
            <caption className="sr-only">
              {board.season} {board.finalStandings ? "final standings" : "standings"} for {board.name}
            </caption>
            <colgroup>
              <col className="col-rank" />
              <col />
              {points ? (
                <col className="col-points" />
              ) : (
                <>
                  <col className="col-num" />
                  <col className="col-num" />
                  <col className="col-num" />
                </>
              )}
            </colgroup>
            <thead>
              <tr>
                <th className="num" scope="col">
                  RK
                </th>
                <th scope="col">Team</th>
                {points ? (
                  <th className="num" scope="col">
                    PTS
                  </th>
                ) : (
                  <>
                    <th className="num" scope="col">
                      W
                    </th>
                    <th className="num" scope="col">
                      L
                    </th>
                    <th className="num" scope="col">
                      T
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {board.standings.map((team) => (
                <StandingRow key={team.espnTeamId} team={team} points={points} mine={team.espnTeamId === mineId} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function StandingRow({ team, points, mine }: { team: BoardTeam; points: boolean; mine: boolean }) {
  return (
    <tr className={mine ? "is-mine" : undefined}>
      <td className="num">{team.rank ?? "—"}</td>
      <td>
        <Link className="dash-team" href={team.href} title={team.ownerName}>
          <span>{team.name}</span>
        </Link>
      </td>
      {points ? (
        <td className="num">{team.pointsLabel}</td>
      ) : (
        <>
          <td className="num">{team.wins}</td>
          <td className="num">{team.losses}</td>
          <td className="num">{team.ties}</td>
        </>
      )}
    </tr>
  );
}

function Leaders({ board }: { board: HomeBoard }) {
  if (board.leaders.rows.length === 0) return null;
  return (
    <section className="widget" aria-labelledby="dash-leaders">
      <div className="widget-head">
        <h2 id="dash-leaders">{board.leaders.heading}</h2>
        <Link className="widget-more" href="/records?tab=records">
          Career
        </Link>
      </div>
      <ol className="dash-leaders">
        {board.leaders.rows.map((row, index) => (
          <li key={row.id}>
            <Link href={row.href}>
              <span className="dash-leader-rank">{index + 1}</span>
              <span className="dash-leader-id">
                <span className="dash-leader-name">{row.ownerName}</span>
                <span className="dash-leader-team">{row.teamName}</span>
              </span>
              <span className="dash-leader-stat">
                {row.stat}
                <span>{row.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function HomeDashboard({ board }: { board: HomeBoard }) {
  return (
    <div className="dash">
      <header className="dash-banner">
        <div className="dash-banner-copy">
          <p className="kicker">Fantasy baseball</p>
          <div className="dash-banner-title">
            <h1>{board.name}</h1>
            <p className="dash-season">{board.season} season</p>
          </div>
          <p className="dash-meta">
            {board.scoringLabel} · {board.teamCount} {board.teamCount === 1 ? "team" : "teams"} · {board.visibility} ·
            Synced {board.syncedLabel}
          </p>
        </div>
        <Link className="dash-settings" href="/sync" aria-label="League settings">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.1 7.1 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.59.24-1.13.56-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.4.31.6.22l2.39-.96c.5.38 1.04.7 1.63.94l.36 2.54c.05.24.26.42.5.42h3.84c.24 0 .45-.18.5-.42l.36-2.54c.59-.24 1.13-.56 1.63-.94l2.39.96c.22.09.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7Z" />
          </svg>
        </Link>
      </header>
      <div className="dash-side">
        <MyTeam board={board} />
        <QuickLinks board={board} />
      </div>
      <div className="dash-main">
        <Finishers board={board} />
        <Week board={board} />
      </div>
      <div className="dash-rail">
        <StandingsTable board={board} />
        <Leaders board={board} />
      </div>
    </div>
  );
}
