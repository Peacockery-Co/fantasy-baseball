"use client";

import { useRouter } from "next/navigation";
import type { FormEvent, ReactNode } from "react";
import { DraftBoardExplorer } from "@/components/draft-board-explorer";
import { draftExplorerFor } from "@/lib/draft-board";
import { draftBoardHref, draftBoards, latestDraftSeason, type DraftBoard } from "@/lib/drafts";

const seasons = [...draftBoards].map((board) => board.season).sort((a, b) => b - a);

function Chevron() {
  return (
    <svg className="archive-chevron" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M2.5 4.5 6 8l3.5-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function boardPlace(caption: string): string {
  const split = caption.split(" — ");
  return split[1] ?? caption;
}

function SeasonForm({ season, onShow }: { season: number; onShow: (year: number) => void }) {
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const year = Number(new FormData(event.currentTarget).get("season"));
    if (seasons.includes(year)) onShow(year);
  }

  return (
    <form
      key={season}
      className="draft-board-bar"
      method="get"
      action="/drafts"
      onSubmit={onSubmit}
      onChange={(event) => {
        const year = Number(new FormData(event.currentTarget).get("season"));
        if (seasons.includes(year)) onShow(year);
      }}
    >
      <input type="hidden" name="tab" value="board" />
      <label className="archive-pill">
        <span aria-hidden="true">Season {season}</span>
        <Chevron />
        <select name="season" defaultValue={String(season)} aria-label="Season">
          {seasons.map((year) => (
            <option key={year} value={year}>
              Season {year}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="sr-only">
        Show season
      </button>
    </form>
  );
}

function PublishedBoard({ board }: { board: DraftBoard }) {
  return (
    <figure className="draft-published">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={board.image} alt={board.caption} />
      <figcaption>
        {board.note ? <p className="draft-note">{board.note}</p> : null}
        {board.file ? (
          <p className="draft-file">
            <a href={board.file.href} download={board.file.name}>
              Download {board.season} draft board
              <span className="sr-only"> ({board.file.name})</span>
            </a>
            <span>
              {board.file.kind}, {board.file.size}
            </span>
          </p>
        ) : null}
      </figcaption>
    </figure>
  );
}

export function DraftBoardPanel({ season }: { season: number }) {
  const router = useRouter();
  const latest = latestDraftSeason();
  const selected = seasons.includes(season) ? season : latest;
  const explorer = draftExplorerFor(selected);
  const published = draftBoards.find((board) => board.season === selected);
  const place = published ? boardPlace(published.caption) : "";

  function show(next: number) {
    router.push(draftBoardHref(next), { scroll: false });
  }

  let body: ReactNode;
  if (explorer) {
    body = (
      <DraftBoardExplorer
        explorer={explorer}
        place={place}
        file={published?.file}
        seasonSlot={<SeasonForm season={selected} onShow={show} />}
      />
    );
  } else if (published) {
    body = (
      <>
        <SeasonForm season={selected} onShow={show} />
        {place ? <p className="archive-lead">{place}</p> : null}
        <PublishedBoard board={published} />
      </>
    );
  } else {
    body = (
      <>
        <SeasonForm season={selected} onShow={show} />
        <p className="archive-empty">No draft board for {selected}.</p>
      </>
    );
  }

  return <div className="draft-board-panel">{body}</div>;
}
