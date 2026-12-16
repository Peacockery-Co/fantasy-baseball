import Link from "next/link";
import { ArchiveBar } from "@/components/archive-bar";
import { ARCHIVE_TAB_LABEL, type ArchiveQuery } from "@/lib/archive-query";
import {
  awardTitle,
  careerEntriesFor,
  careerRowsFor,
  careerSeasonRows,
  categoryAward,
  filterChoices,
  recordSectionsFor,
  type SeasonRow,
} from "@/lib/archive";
import { formatStatValue, statLabel } from "@/lib/espn/format";
import { LEAGUE_AWARD_SOURCE } from "@/lib/league-awards";
import { LEAGUE_RECORD_SOURCE, type LeagueRecord } from "@/lib/league-records";
import type { DirectoryView } from "@/lib/load-directory";
import { formatGamesBack, formatPercentage, formatPoints } from "@/lib/present";
import { formatWinPercent } from "@/lib/team-directory";

const SEASON_AWARDS = [
  { key: "leagueChampionship" as const, src: "/icons/trophy.svg", label: "League Championships" },
  { key: "regularSeasonTitle" as const, src: "/icons/medal.svg", label: "Regular Season Winner" },
  { key: "playoffAppearance" as const, src: "/icons/boxing-glove.svg", label: "Playoff Appearances" },
];

const RECORD_COLUMNS = [
  ["W", "Wins"],
  ["L", "Losses"],
  ["T", "Ties"],
  ["PCT", "Winning percentage"],
  ["GB", "Games back"],
  ["PF", "Points for"],
  ["PA", "Points against"],
  ["STRK", "Streak"],
] as const;

function showsWhen(records: LeagueRecord[]) {
  return records.every((record) => record.when);
}

function showsPlayer(records: LeagueRecord[]) {
  return records.some((record) => record.player);
}

function RecordTable({ title, records }: { title: string; records: LeagueRecord[] }) {
  const when = showsWhen(records);
  const player = showsPlayer(records);

  return (
    <div className="table-scroll">
      <table className="archive-grid">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr>
            <th scope="col">Record</th>
            <th className="num" scope="col">
              Mark
            </th>
            {player ? <th scope="col">Player</th> : null}
            <th className="num" scope="col">
              Season
            </th>
            {when ? <th scope="col">When</th> : null}
            <th scope="col">Team</th>
            <th scope="col">Manager</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id}>
              <th scope="row">{record.category}</th>
              <td className="num">{record.mark}</td>
              {player ? (
                <td className="wrap">
                  {record.player ?? "—"}
                  {record.line ? <span className="record-line">{record.line}</span> : null}
                </td>
              ) : null}
              <td className="num">
                {record.season}
                {!when && record.when ? <span className="record-line">{record.when}</span> : null}
              </td>
              {when ? <td>{record.when}</td> : null}
              <td className="wrap">{record.team}</td>
              <td className="wrap">{record.manager}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TeamLink({ row, children }: { row: SeasonRow; children: string }) {
  return <Link href={`/leagues/${row.leagueId}/teams/${row.espnTeamId}`}>{children}</Link>;
}

function StoredEmpty({ message }: { message: string }) {
  return (
    <section className="panel">
      <p className="empty-copy">{message}</p>
      <p className="teams-links section-links">
        <Link href="/sync">Sync a league</Link>
      </p>
    </section>
  );
}

function RecordsBody({ query, directory }: { query: ArchiveQuery; directory: DirectoryView | null }) {
  const managerView = query.group === "manager" || query.span === "career";
  const sections = managerView ? [] : recordSectionsFor(query);
  const totals =
    directory && managerView && query.season === "all" && query.category === "all"
      ? careerEntriesFor(directory.entries, query)
      : null;
  const seasonLines =
    directory && managerView && query.season !== "all" && query.category === "all"
      ? careerSeasonRows(directory.entries, query)
      : null;
  const careerBlocked = managerView && query.category !== "all";
  const hasRows =
    sections.length > 0 || (totals != null && totals.length > 0) || (seasonLines != null && seasonLines.length > 0);

  return (
    <div className="section-stack">
      {sections.map((group) => (
        <section key={group.id} className="archive-block" aria-labelledby={group.id}>
          <h2 id={group.id}>{group.title}</h2>
          <RecordTable title={group.title} records={group.records} />
          {group.notes.length > 0 ? (
            <ul className="panel-notes">
              {group.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
      {totals != null && totals.length > 0 && directory && !directory.sample ? (
        <p className="teams-note record-career-note">Career totals below add every season saved for this league.</p>
      ) : null}
      {totals != null && totals.length > 0 ? (
        <section className="archive-block" aria-labelledby="career-records">
          <h2 id="career-records">Career records</h2>
          <div className="table-scroll">
            <table className="archive-grid">
              <caption className="sr-only">Career records</caption>
              <thead>
                <tr>
                  <th className="num" scope="col">
                    RK
                  </th>
                  <th scope="col">Manager</th>
                  <th scope="col">Team</th>
                  <th className="num" scope="col">
                    W
                  </th>
                  <th className="num" scope="col">
                    L
                  </th>
                  <th className="num" scope="col">
                    T
                  </th>
                  <th className="num" scope="col">
                    PCT
                  </th>
                  <th className="num" scope="col">
                    PF
                  </th>
                </tr>
              </thead>
              <tbody>
                {totals.map((entry, index) => {
                  const latest = entry.seasons[0];
                  return (
                    <tr key={entry.id}>
                      <td className="num">{index + 1}</td>
                      <td>{entry.ownerName}</td>
                      <td className="wrap">
                        {latest ? (
                          <Link href={`/leagues/${latest.leagueId}/teams/${latest.espnTeamId}`}>{entry.teamName}</Link>
                        ) : (
                          entry.teamName
                        )}
                      </td>
                      <td className="num">{entry.wins}</td>
                      <td className="num">{entry.losses}</td>
                      <td className="num">{entry.ties}</td>
                      <td className="num">{formatWinPercent(entry.percentage)}%</td>
                      <td className="num">{formatPoints(entry.points)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {seasonLines != null && seasonLines.length > 0 ? (
        <section className="archive-block" aria-labelledby="career-season">
          <h2 id="career-season">{query.season}</h2>
          <div className="table-scroll">
            <table className="archive-grid">
              <caption className="sr-only">{query.season} standings</caption>
              <thead>
                <tr>
                  <th scope="col">Finish</th>
                  <th scope="col">Manager</th>
                  <th scope="col">Team</th>
                  <th scope="col">Record</th>
                </tr>
              </thead>
              <tbody>
                {seasonLines.map((row) => (
                  <tr key={`${row.season}-${row.espnTeamId}`}>
                    <td>{row.place}</td>
                    <td>{row.ownerName}</td>
                    <td className="wrap">
                      <TeamLink row={row}>{row.teamName}</TeamLink>
                    </td>
                    <td>{row.record}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {!hasRows ? (
        careerBlocked ? (
          <p className="archive-empty">Career totals are win-loss records. Choose All categories to see them.</p>
        ) : query.group === "manager" && !directory ? (
          <StoredEmpty message="No career totals are stored yet." />
        ) : (
          <p className="archive-empty">No records match these filters.</p>
        )
      ) : null}
    </div>
  );
}

function finishRank(place: string): string {
  const value = Number.parseInt(place, 10);
  return Number.isFinite(value) ? String(value) : "—";
}

function recordParts(row: SeasonRow): { wins: number | null; losses: number | null; ties: number | null } {
  if (row.wins != null && row.losses != null) {
    return { wins: row.wins, losses: row.losses, ties: row.ties ?? 0 };
  }
  const [wins, losses, ties] = row.record.split("-").map((part) => Number(part));
  return {
    wins: Number.isFinite(wins) ? wins : null,
    losses: Number.isFinite(losses) ? losses : null,
    ties: Number.isFinite(ties) ? ties : row.record.includes("-") ? 0 : null,
  };
}

function countText(value: number | null): string {
  return value == null ? "—" : String(value);
}

function percentText(row: SeasonRow, wins: number | null, losses: number | null, ties: number | null): string {
  if (typeof row.percentage === "number" && Number.isFinite(row.percentage)) return formatPercentage(row.percentage);
  const games = (wins ?? 0) + (losses ?? 0) + (ties ?? 0);
  if (wins == null || games === 0) return "—";
  return formatPercentage(wins / games);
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

function CareerBody({ query, directory }: { query: ArchiveQuery; directory: DirectoryView | null }) {
  if (!directory) return <StoredEmpty message="No seasons are stored yet." />;
  const rows = careerRowsFor(directory.entries, query);
  if (rows.length === 0) return <p className="archive-empty">No seasons match these filters.</p>;
  const categories = directory.scoringItems;
  const showSeason = query.season === "all";

  return (
    <div className="career-scroll table-scroll">
      <table className="grid career-grid">
        <caption className="sr-only">
          {showSeason ? "Career standings and category totals" : `${query.season} standings and category totals`}
        </caption>
        <thead>
          <tr>
            <th className="manager" scope="col">
              Manager
            </th>
            <th scope="col">Awards</th>
            {showSeason ? (
              <th className="num" scope="col">
                <abbr title="Season">Season</abbr>
              </th>
            ) : null}
            <th className="num" scope="col">
              <abbr title="Rank">RK</abbr>
            </th>
            {RECORD_COLUMNS.map(([label, title]) => (
              <th key={label} className="num" scope="col">
                <abbr title={title}>{label}</abbr>
              </th>
            ))}
            {categories.map((item, index) => {
              const award = awardTitle(item.statId);
              const label = statLabel(item.statId);
              return (
                <th key={item.statId} className={`num${index === 0 ? " cat-start" : ""}`} scope="col">
                  <span className="stat-head">
                    <abbr title={award ?? label}>{label}</abbr>
                    {item.isReverseItem ? <span className="reverse-mark">↓</span> : null}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const record = recordParts(row);
            const numbers = [
              countText(record.wins),
              countText(record.losses),
              countText(record.ties),
              percentText(row, record.wins, record.losses, record.ties),
              gamesBackText(row.gamesBack),
              pointsText(row.pointsFor),
              pointsText(row.pointsAgainst),
              row.streak?.trim() ? row.streak : "—",
            ];
            return (
              <tr key={`${row.season}-${row.espnTeamId}`}>
                <th className="manager" scope="row">
                  <TeamLink row={row}>{row.ownerName}</TeamLink>
                </th>
                <td className="awards">
                  <AwardIcons row={row} />
                </td>
                {showSeason ? <td className="num">{row.season}</td> : null}
                <td className="num">{row.standing ?? finishRank(row.place)}</td>
                {numbers.map((value, index) => (
                  <td key={RECORD_COLUMNS[index][0]} className="num">
                    {value}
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

export function LeagueArchive({ query, directory }: { query: ArchiveQuery; directory: DirectoryView | null }) {
  const choices = filterChoices(directory?.entries ?? []);

  return (
    <main className="teams-home">
      <div className="teams-home-inner">
        <h1 className="sr-only">{ARCHIVE_TAB_LABEL[query.tab]}</h1>
        {directory?.sample ? (
          <p className="teams-note">Sample data for {directory.name}. These records are stored in the app.</p>
        ) : null}
        <div className="archive-card">
          <ArchiveBar
            query={query}
            seasons={choices.seasons}
            managers={choices.managers}
            currentSeason={directory?.season ?? null}
          />
          <div id="archive-panel" role="tabpanel" aria-labelledby={`archive-tab-${query.tab}`}>
            {query.tab === "history" ? (
              <RecordsBody query={query} directory={directory} />
            ) : (
              <CareerBody query={query} directory={directory} />
            )}
            {query.tab === "history" ? (
              <p className="archive-footnote">
                Published in the <a href={LEAGUE_RECORD_SOURCE.url}>league record book</a> for {LEAGUE_RECORD_SOURCE.name}.
              </p>
            ) : (
              <p className="archive-footnote">
                Standings and category totals in one table. Blue numbers won the award for that season, from the{" "}
                <a href={LEAGUE_AWARD_SOURCE.url}>league awards page</a>.
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
