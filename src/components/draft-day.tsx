"use client";

import Image from "next/image";
import {
  createContext,
  memo,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from "react";
import {
  draftDays,
  draftLocation,
  draftPhotoSrc,
  type DraftDay as DraftDayEvent,
} from "@/lib/draft-day";
import { TickRail, type TickItem } from "@/components/tick-rail";

type OpenPhoto = { year: number; index: number };
type OpenPhotoFn = (draft: DraftDayEvent, index: number, button: HTMLButtonElement) => void;

const photoOpener = createContext<RefObject<OpenPhotoFn | null> | null>(null);
const seasons = [...draftDays].reverse();
const tickItems: TickItem[] = seasons.map((draft) => ({
  id: `draft-${draft.year}`,
  title: String(draft.year),
  description: `${draft.inaugural ? "Inaugural draft. " : ""}${draftLocation(draft)}. ${draft.date}.`,
}));

const DraftYearRail = memo(function DraftYearRail() {
  const opener = useContext(photoOpener);

  return (
    <TickRail label="Draft years" items={tickItems}>
      {seasons.map((draft) => {
        const location = draftLocation(draft);
        return (
          <section key={draft.year} id={`draft-${draft.year}`} className="tkr-section" aria-labelledby={`draft-${draft.year}-title`}>
            <h2 id={`draft-${draft.year}-title`}>{draft.year}</h2>
            {draft.inaugural ? <p className="draft-kicker">Inaugural draft</p> : null}
            <p className="draft-place">{location}</p>
            <p className="draft-meta">
              <time dateTime={draft.dateISO}>{draft.date}</time>
            </p>
            {draft.photos.length > 0 ? (
              <ul className="draft-photos">
                {draft.photos.map((item, index) => (
                  <li key={`${draft.year}-${item.file}`}>
                    <button
                      type="button"
                      className="draft-photo"
                      aria-label={`Open ${photoName(draft, index)}`}
                      onClick={(event) => opener?.current?.(draft, index, event.currentTarget)}
                    >
                      <Image
                        src={draftPhotoSrc(item.file)}
                        alt=""
                        fill
                        sizes="(max-width: 700px) 50vw, 220px"
                        style={{ objectFit: "cover" }}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
    </TickRail>
  );
});

function photoName(draft: DraftDayEvent, index: number): string {
  return `Photo ${index + 1} of ${draft.photos.length}, ${draft.year} draft at ${draftLocation(draft)}`;
}

export function DraftDay() {
  const titleId = useId();
  const countId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const openPhotoRef = useRef<OpenPhotoFn | null>(null);
  const [open, setOpen] = useState<OpenPhoto | null>(null);

  const current = open ? draftDays.find((draft) => draft.year === open.year) : undefined;
  const photo = current && open ? current.photos[open.index] : undefined;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !photo || dialog.open) return;
    dialog.showModal();
    closeRef.current?.focus();
  }, [photo]);

  function close() {
    dialogRef.current?.close();
  }

  function onDialogClose() {
    setOpen(null);
    openerRef.current?.focus();
    openerRef.current = null;
  }

  function move(delta: number) {
    if (!open || !current) return;
    const index = open.index + delta;
    if (index < 0 || index >= current.photos.length) return;
    setOpen({ year: open.year, index });
  }

  function onDialogKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    }
  }

  function onDialogClick(event: MouseEvent<HTMLDialogElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) event.currentTarget.close();
  }

  function openPhoto(draft: DraftDayEvent, index: number, button: HTMLButtonElement) {
    openerRef.current = button;
    setOpen({ year: draft.year, index });
  }
  openPhotoRef.current = openPhoto;

  return (
    <>
      <photoOpener.Provider value={openPhotoRef}>
        <DraftYearRail />
      </photoOpener.Provider>
      <dialog
        ref={dialogRef}
        className="draft-lightbox"
        aria-labelledby={titleId}
        aria-describedby={photo ? countId : undefined}
        onClose={onDialogClose}
        onKeyDown={onDialogKeyDown}
        onClick={onDialogClick}
      >
        {current && photo && open ? (
          <>
            <header className="draft-lightbox-header">
              <div>
                <h2 id={titleId}>
                  {current.year} draft at {draftLocation(current)}
                </h2>
                <p id={countId} className="draft-lightbox-count" aria-live="polite">
                  Photo {open.index + 1} of {current.photos.length}
                </p>
              </div>
              <button ref={closeRef} type="button" className="history-dialog-close" onClick={close} aria-label="Close">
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
            <Image
              key={photo.file}
              src={draftPhotoSrc(photo.file)}
              alt={photoName(current, open.index)}
              width={photo.width}
              height={photo.height}
              sizes="(max-width: 960px) 100vw, 960px"
              className="draft-lightbox-photo"
              priority
            />
            {current.photos.length > 1 ? (
              <div className="draft-lightbox-nav">
                <button type="button" className="button-quiet" onClick={() => move(-1)} disabled={open.index === 0}>
                  Previous
                </button>
                <button
                  type="button"
                  className="button-quiet"
                  onClick={() => move(1)}
                  disabled={open.index === current.photos.length - 1}
                >
                  Next
                </button>
              </div>
            ) : null}
          </>
        ) : null}
      </dialog>
    </>
  );
}
