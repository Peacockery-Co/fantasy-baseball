import Link from "next/link";
import type { ReactNode } from "react";
import { ArchiveBar } from "@/components/archive-bar";
import { CareerTable } from "@/components/career-table";
import { TeamChip } from "@/components/team-chip";
import { TeamDirectory } from "@/components/team-directory";
import { ARCHIVE_TAB_LABEL, type ArchiveQuery } from "@/lib/archive-query";
import { careerRowsFor, filterChoices, recordSectionsFor } from "@/lib/archive";
import { seasonAwardsFor, type AwardWinner } from "@/lib/league-awards";
import type { LeagueRecord } from "@/lib/league-records";
import { badgeColor, teamNameAbbrev } from "@/lib/present";
import type { DirectoryView } from "@/lib/load-directory";
import type { DirectoryEntry } from "@/lib/team-directory";

function teamKey(season: number, name: string): string {
  return `${season}:${name.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

function chipsFor(entries: DirectoryEntry[]) {
  const chips = new Map<string, { abbrev: string; name: string; teamId: number; href: string }>();
  for (const entry of entries) {
    for (const season of entry.seasons) {
      chips.set(teamKey(season.season, season.teamName), {
        abbrev: season.abbrev,
        name: season.teamName,
        teamId: season.espnTeamId,
        href: `/leagues/${season.leagueId}/teams/${season.espnTeamId}`,
      });
    }
  }
  return chips;
}

function winnerLabel(show: ArchiveQuery["show"]): string {
  if (show === "playoffs") return "Playoff teams";
  if (show === "regular") return "Regular season winners";
  return "Champions";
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

function showsWhen(records: LeagueRecord[]) {
  return records.every((record) => record.when);
}

function showsPlayer(records: LeagueRecord[]) {
  return records.some((record) => record.player);
}

function AwardsBody({ query, directory }: { query: ArchiveQuery; directory: DirectoryView | null }) {
  const chips = chipsFor(directory?.entries ?? []);
  const sections = recordSectionsFor({ ...query, span: "all", category: "all", season: "all" });
  const awards = seasonAwardsFor({
    award: "all",
    order: query.group === "manager" ? "manager" : "season",
    season: "all",
    manager: query.manager,
  });
  const hasAwards = awards.some((award) => award.winners.length > 0);
  if (sections.length === 0 && !hasAwards) {
    return <p className="archive-empty">No awards match these filters.</p>;
  }

  return (
    <div className="section-stack">
      {sections.map((section) => (
        <section key={section.id} className="archive-block" aria-labelledby={section.id}>
          <div className="archive-heading">
            <h2 id={section.id}>{section.title}</h2>
          </div>
          <RecordTable title={section.title} records={section.records} chips={chips} />
          {section.notes.length > 0 ? (
            <ul className="panel-notes">
              {section.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
      {awards.map((award) => (
        <section key={award.id} className="archive-block" aria-labelledby={`award-${award.id}`}>
          <div className="archive-heading">
            <div className="archive-award-title">
              <h2 id={`award-${award.id}`}>{award.name}</h2>
              <p className="archive-subtitle">{award.subtitle}</p>
            </div>
            {award.note ? <p className="archive-award-note">{award.note}</p> : null}
          </div>
          {award.winners.length === 0 ? (
            <p className="archive-empty">No seasons match these filters.</p>
          ) : (
            <AwardTable
              awardId={award.id}
              stat={award.stat}
              name={award.name}
              winners={award.winners}
              chips={chips}
            />
          )}
        </section>
      ))}
    </div>
  );
}

function colorId(name: string): number {
  let hash = 0;
  for (const char of name) hash = Math.imul(hash, 31) + char.charCodeAt(0);
  return hash >>> 0;
}

function AwardTeam({
  chips,
  winner,
}: {
  chips: ReturnType<typeof chipsFor>;
  winner: AwardWinner;
}) {
  const chip = chips.get(teamKey(winner.season, winner.team));
  if (!chip) return <TeamChip name={winner.team} teamId={colorId(winner.team)} />;
  return <TeamChip name={chip.name} teamId={chip.teamId} href={chip.href} />;
}

function RecordTeam({
  chips,
  record,
}: {
  chips: ReturnType<typeof chipsFor>;
  record: LeagueRecord;
}) {
  const chip = chips.get(teamKey(record.season, record.team));
  const name = record.team;
  const teamId = chip?.teamId ?? colorId(name);
  const inner = (
    <>
      <span className="badge" style={{ background: badgeColor(teamId) }} aria-hidden="true">
        {teamNameAbbrev(chip?.name ?? name)}
      </span>
      <span>{name}</span>
    </>
  );
  if (!chip) return <span className="team-cell">{inner}</span>;
  return (
    <Link href={chip.href} className="team-cell">
      {inner}
    </Link>
  );
}

function RecordTable({
  title,
  records,
  chips,
}: {
  title: string;
  records: LeagueRecord[];
  chips: ReturnType<typeof chipsFor>;
}) {
  const when = showsWhen(records);
  const player = showsPlayer(records);

  return (
    <div className="table-scroll">
      <table className={["archive-grid record-grid", player && "has-player", when && "has-when"].filter(Boolean).join(" ")}>
        <caption className="sr-only">{title}</caption>
        <colgroup>
          <col className="col-record" />
          <col className="col-mark" />
          {player ? <col className="col-player" /> : null}
          <col className="col-season" />
          {when ? <col className="col-when" /> : null}
          <col className="col-team" />
          <col className="col-manager" />
        </colgroup>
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
          {records.map((record, index) => (
            <tr key={record.id} className={index % 2 === 1 ? "shade" : undefined}>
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
              <td className="wrap">
                <RecordTeam chips={chips} record={record} />
              </td>
              <td className="wrap">{record.manager}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AwardTable({
  awardId,
  stat,
  name,
  winners,
  chips,
}: {
  awardId: string;
  stat: string;
  name: string;
  winners: AwardWinner[];
  chips: ReturnType<typeof chipsFor>;
}) {
  return (
    <div className="table-scroll">
      <table className="archive-grid award-grid">
        <caption className="sr-only">{name}</caption>
        <colgroup>
          <col className="col-season" />
          <col className="col-manager" />
          <col className="col-team" />
          <col className="col-stat" />
        </colgroup>
        <thead>
          <tr>
            <th className="num" scope="col">
              Season
            </th>
            <th scope="col">Manager</th>
            <th scope="col">Team</th>
            <th className="num stat" scope="col">
              {stat}
            </th>
          </tr>
        </thead>
        <tbody>
          {winners.map((winner, index) => (
            <tr key={`${awardId}-${winner.season}-${winner.manager}-${winner.team}`} className={index % 2 === 1 ? "shade" : undefined}>
              <td className="num">{winner.season}</td>
              <td>{winner.manager}</td>
              <td className="wrap">
                <AwardTeam chips={chips} winner={winner} />
              </td>
              <td className="num stat">{winner.tie ? `${winner.mark} (tie)` : winner.mark}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HomeBody({ directory }: { directory: DirectoryView | null }) {
  if (!directory) return <StoredEmpty message="No teams are stored yet." />;
  return (
    <div className="league-home">
      <TeamDirectory entries={directory.entries} />
    </div>
  );
}

function CareerBody({ query, directory }: { query: ArchiveQuery; directory: DirectoryView | null }) {
  if (!directory) return <StoredEmpty message="No seasons are stored yet." />;
  const rows = careerRowsFor(directory.entries, query);
  if (rows.length === 0) {
    return (
      <p className="archive-empty">
        {query.tab === "winners" ? `No ${winnerLabel(query.show).toLowerCase()} match these filters.` : "No seasons match these filters."}
      </p>
    );
  }
  const categories = directory.scoringItems;
  const showSeason = query.season === "all";

  const caption =
    query.tab === "winners"
      ? `${winnerLabel(query.show)}${showSeason ? " across all seasons" : ` in ${query.season}`}`
      : showSeason
        ? "Career standings and category totals"
        : `${query.season} standings and category totals`;

  return <CareerTable rows={rows} categories={categories} showSeason={showSeason} caption={caption} />;
}

export function LeagueArchive({
  query,
  directory,
  trades,
}: {
  query: ArchiveQuery;
  directory: DirectoryView | null;
  trades?: ReactNode;
}) {
  const choices = filterChoices(directory?.entries ?? []);

  return (
    <main className="page-container">
      <div className="page-container-inner">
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
            {query.tab === "home" ? (
              <HomeBody directory={directory} />
            ) : query.tab === "awards" ? (
              <AwardsBody query={query} directory={directory} />
            ) : query.tab === "trades" ? (
              (trades ?? <p className="archive-empty">Trades could not be loaded.</p>)
            ) : (
              <CareerBody query={query} directory={directory} />
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
