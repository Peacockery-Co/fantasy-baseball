import { HistoryDialog } from "@/components/history-dialog";
import { formatRecord } from "@/lib/present";
import { formatWinPercent, type DirectoryEntry } from "@/lib/team-directory";

function initials(name: string): string {
  const base = name.split(/\bAKA\b/i)[0]?.trim() || name;
  const words = base.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function statText(value: number | null): string {
  return value == null ? "—" : String(value);
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <div className="stat-row">
      <dt>
        <img src={icon} alt="" width={16} height={16} />
        {label}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}

export function TeamDirectory({ entries }: { entries: DirectoryEntry[] }) {
  if (entries.length === 0) {
    return <p className="teams-empty">This league has no teams stored.</p>;
  }

  return (
    <ul className="manager-grid">
      {entries.map((entry) => {
        const games = entry.wins + entry.losses + entry.ties;
        return (
          <li key={entry.id}>
            <article className="manager-card">
              <div className="manager-id">
                <span className="manager-avatar" aria-hidden="true">
                  {initials(entry.ownerName)}
                </span>
                <div>
                  <h2 className="manager-name">{entry.ownerName}</h2>
                  <p className="manager-wins">{formatWinPercent(entry.percentage)}% Career Wins</p>
                </div>
              </div>
              <dl className="stat-rows">
                <Stat
                  icon="/icons/boxing-glove.svg"
                  label="Playoff Appearances"
                  value={statText(entry.playoffAppearances)}
                />
                <Stat
                  icon="/icons/medal.svg"
                  label="Regular Season Winner"
                  value={statText(entry.regularSeasonTitles)}
                />
                <Stat
                  icon="/icons/trophy.svg"
                  label="League Championships"
                  value={statText(entry.leagueChampionships)}
                />
              </dl>
              <p className="wlt-record">
                WLT Record: {games === 0 ? "—" : formatRecord(entry.wins, entry.losses, entry.ties)}
              </p>
              <HistoryDialog
                id={entry.id}
                ownerName={entry.ownerName}
                initials={initials(entry.ownerName)}
                winPercent={formatWinPercent(entry.percentage)}
                seasons={entry.seasons}
              />
            </article>
          </li>
        );
      })}
    </ul>
  );
}
