import type { Metadata } from "next";
import Link from "next/link";
import { SectionFrame } from "@/components/section-frame";
import { LEAGUE_RECORD_SOURCE, leagueRecordSections, type LeagueRecord } from "@/lib/league-records";
import { loadDirectory } from "@/lib/load-directory";
import { formatPoints } from "@/lib/present";
import { formatWinPercent } from "@/lib/team-directory";

export const metadata: Metadata = {
  title: "Records",
  description: "Single-season and weekly matchup records for Fantasy Baseballers Anonymous.",
};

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
      <table className="grid record-grid">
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

export default async function RecordsPage() {
  const directory = await loadDirectory();

  const book = (
    <div className="section-stack">
      {leagueRecordSections.map((group) => (
        <section key={group.id} className="panel" aria-labelledby={group.id}>
          <header className="panel-header">
            <h2 id={group.id}>{group.title}</h2>
            <p>{group.records.length}</p>
          </header>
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
    </div>
  );

  const career =
    directory && directory.entries.length > 0 ? (
      <section className="panel" aria-labelledby="career-records">
        <header className="panel-header">
          <h2 id="career-records">Career records</h2>
          <p>{directory.entries.length} managers</p>
        </header>
        <div className="table-scroll">
          <table className="grid">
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
              {directory.entries.map((entry, index) => {
                const latest = entry.seasons[0];
                return (
                  <tr key={entry.id}>
                    <td className="num">{index + 1}</td>
                    <td>{entry.ownerName}</td>
                    <td className="wrap">
                      {latest ? (
                        <Link href={`/leagues/${latest.leagueId}/teams/${latest.espnTeamId}`}>
                          {entry.teamName}
                        </Link>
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
    ) : null;

  if (!directory) {
    return (
      <main className="teams-home">
        <div className="teams-home-inner">
          <header className="section-heading">
            <h1>Records</h1>
            <p className="teams-lede">
              Single-season and weekly matchup records for {LEAGUE_RECORD_SOURCE.name}.
            </p>
            <p className="footnote record-source">
              Published in the{" "}
              <a href={LEAGUE_RECORD_SOURCE.url}>league record book</a>.
            </p>
          </header>
          {book}
        </div>
      </main>
    );
  }

  return (
    <SectionFrame
      title="Records"
      lede={`Single-season and weekly matchup records for ${LEAGUE_RECORD_SOURCE.name}.`}
      sample={false}
      leagueName={directory.name}
    >
      <p className="footnote record-source">
        Published in the <a href={LEAGUE_RECORD_SOURCE.url}>league record book</a>.
      </p>
      {book}
      {directory.sample ? (
        <p className="teams-note record-career-note">
          Sample data for {directory.name}. Career totals below are stored in the app.
        </p>
      ) : (
        <p className="teams-note record-career-note">
          Career totals below add every season saved for this league.
        </p>
      )}
      {career}
    </SectionFrame>
  );
}
