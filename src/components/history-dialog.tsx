"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";

let scrollLocked = false;
let lockedScrollY = 0;

function lockPageScroll() {
  if (scrollLocked) return;
  scrollLocked = true;
  lockedScrollY = window.scrollY;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  const { style } = document.body;
  style.position = "fixed";
  style.top = `-${lockedScrollY}px`;
  style.left = "0";
  style.right = "0";
  style.width = "100%";
  style.paddingRight = scrollbar > 0 ? `${scrollbar}px` : "";
}

function unlockPageScroll() {
  const { style } = document.body;
  if (!scrollLocked && style.position !== "fixed") return;
  const y = scrollLocked ? lockedScrollY : Math.abs(Number.parseInt(style.top || "0", 10)) || 0;
  scrollLocked = false;
  style.position = "";
  style.top = "";
  style.left = "";
  style.right = "";
  style.width = "";
  style.paddingRight = "";
  window.scrollTo(0, y);
}

export type HistorySeason = {
  season: number;
  teamName: string;
  record: string;
  place: string;
  leagueId: string;
  espnTeamId: number;
  playoffAppearance: boolean;
  regularSeasonTitle: boolean;
  leagueChampionship: boolean;
};

function rosterHref(season: HistorySeason): string {
  return `/leagues/${season.leagueId}/teams/${season.espnTeamId}`;
}

type AwardTip = { label: string; left: number; top: number };

const AWARDS = [
  { key: "leagueChampionship" as const, src: "/icons/trophy.svg", label: "League Championships" },
  { key: "regularSeasonTitle" as const, src: "/icons/medal.svg", label: "Regular Season Winner" },
  { key: "playoffAppearance" as const, src: "/icons/boxing-glove.svg", label: "Playoff Appearances" },
];

function visibleAwards(season: HistorySeason) {
  return AWARDS.filter((award) => {
    if (!season[award.key]) return false;
    if (award.key === "playoffAppearance" && (season.leagueChampionship || season.regularSeasonTitle)) {
      return false;
    }
    return true;
  });
}

export function HistoryDialog({
  id,
  ownerName,
  initials,
  winPercent,
  seasons,
}: {
  id: string;
  ownerName: string;
  initials: string;
  winPercent: string;
  seasons: HistorySeason[];
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = `history-${id}-title`;
  const dialogId = `history-${id}-dialog`;
  const [open, setOpen] = useState(false);
  const [tip, setTip] = useState<AwardTip | null>(null);

  function showTip(event: MouseEvent<HTMLImageElement>, label: string) {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const icon = event.currentTarget.getBoundingClientRect();
    const frame = dialog.getBoundingClientRect();
    setTip({
      label,
      left: icon.left - frame.left,
      top: icon.top - frame.top,
    });
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const unlock = () => unlockPageScroll();
    dialog.addEventListener("close", unlock);
    return () => {
      dialog.removeEventListener("close", unlock);
      if (dialog.open) unlockPageScroll();
    };
  }, []);

  function openDialog() {
    lockPageScroll();
    dialogRef.current?.showModal();
    setOpen(true);
  }

  function closeDialog() {
    setTip(null);
    dialogRef.current?.close();
  }

  function onDialogClick(event: MouseEvent<HTMLDialogElement>) {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) dialog.close();
  }

  return (
    <>
      <button
        type="button"
        className="history-link"
        onClick={openDialog}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
      >
        See {seasons.length} {seasons.length === 1 ? "season" : "seasons"}
        <img src="/icons/arrow-right.svg" alt="" width={16} height={16} />
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className="history-dialog"
        aria-labelledby={titleId}
        onClick={onDialogClick}
        onClose={() => {
          setTip(null);
          setOpen(false);
        }}
      >
        <header className="history-dialog-header">
          <span className="manager-avatar history-dialog-avatar" aria-hidden="true">
            {initials}
          </span>
          <div className="history-dialog-id">
            <h2 id={titleId} className="history-dialog-name">
              {ownerName}
            </h2>
            <p className="history-dialog-wins">{winPercent}% Career Wins</p>
          </div>
          <button type="button" className="history-dialog-close" onClick={closeDialog} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path
                d="M3.25 3.25L12.75 12.75M12.75 3.25L3.25 12.75"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>
        {seasons.length === 0 ? (
          <p className="history-empty">No seasons are stored for this team.</p>
        ) : (
          <div className="history-table-scroll" onScroll={() => setTip(null)}>
            <table className="history-table">
              <caption className="sr-only">Season history for {ownerName}</caption>
              <thead>
                <tr>
                  <th scope="col">Awards</th>
                  <th scope="col">Year</th>
                  <th scope="col">Team Name</th>
                  <th scope="col">WLT Record</th>
                  <th scope="col">Standing</th>
                </tr>
              </thead>
              <tbody>
                {seasons.map((season) => (
                  <tr key={`${season.leagueId}-${season.season}`}>
                    <td>
                      {visibleAwards(season).length > 0 ? (
                        <span className="history-awards">
                          {visibleAwards(season).map((award) => (
                            <img
                              key={award.key}
                              className="history-award"
                              src={award.src}
                              alt={award.label}
                              width={16}
                              height={16}
                              onMouseEnter={(event) => showTip(event, award.label)}
                              onMouseLeave={() => setTip(null)}
                            />
                          ))}
                        </span>
                      ) : (
                        <span className="sr-only">None</span>
                      )}
                    </td>
                    <td>{season.season}</td>
                    <td>
                      <Link className="history-team-link" href={rosterHref(season)}>
                        {season.teamName}<span className="sr-only">{`, ${season.season} roster`}</span>
                      </Link>
                    </td>
                    <td>{season.record}</td>
                    <td>{season.place}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {tip ? (
          <span className="history-award-tip" role="tooltip" style={{ left: tip.left, top: tip.top }} aria-hidden="true">
            {tip.label}
          </span>
        ) : null}
      </dialog>
    </>
  );
}
