"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { SearchBar } from "@/components/search-bar";
import type { DraftFile } from "@/lib/drafts";
import {
  BOARD_VIEWS,
  boardRows,
  boardStats,
  dealtFor,
  filtersActive,
  isBoardView,
  pickMatches,
  playerLine,
  resultCount,
  rosterFor,
  headerTilt,
  slotLabel,
  sortPicks,
  stickerName,
  stickerShift,
  teamColor,
  tradeMatches,
  tradeNames,
  type BoardView,
  type DraftExplorer,
  type DraftFilters,
  type DraftPick,
  type SortDirection,
  type SortKey,
} from "@/lib/draft-board-view";

const VIEW_LABEL: Record<BoardView, string> = {
  board: "Board",
  teams: "Teams",
  trades: "Trades",
  list: "All Picks",
};

type Persisted = DraftFilters & {
  view: BoardView;
  sort: SortKey;
  direction: SortDirection;
};

const INITIAL: Persisted = {
  view: "board",
  query: "",
  team: "",
  keepers: false,
  traded: false,
  sort: "pick",
  direction: "asc",
};

const SORT_KEYS: SortKey[] = ["pick", "round", "manager", "player", "from"];

function storageKey(season: number): string {
  return `fba-draft-board-${season}`;
}

function readPersisted(explorer: DraftExplorer): Persisted {
  const next = { ...INITIAL };
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(explorer.season)) ?? "{}") as Partial<Persisted>;
    if (typeof raw.view === "string" && isBoardView(raw.view)) next.view = raw.view;
    if (typeof raw.query === "string") next.query = raw.query;
    if (typeof raw.team === "string" && (raw.team === "" || explorer.managers.includes(raw.team))) next.team = raw.team;
    if (typeof raw.keepers === "boolean") next.keepers = raw.keepers;
    if (typeof raw.traded === "boolean") next.traded = raw.traded;
    if (typeof raw.sort === "string" && SORT_KEYS.includes(raw.sort as SortKey)) next.sort = raw.sort as SortKey;
    if (raw.direction === "asc" || raw.direction === "desc") next.direction = raw.direction;
  } catch {
    // A damaged saved board falls back to the full board.
  }
  const hash = location.hash.slice(1);
  if (isBoardView(hash)) next.view = hash;
  return next;
}

function teamStyle(manager: string, managers: readonly string[]): CSSProperties {
  return { "--c": teamColor(manager, managers) } as CSSProperties;
}

function stickerStyle(pick: DraftPick, managers: readonly string[]): CSSProperties {
  const shift = stickerShift(pick.pick);
  return { "--c": teamColor(pick.manager, managers), "--x": shift.x, "--y": shift.y, "--r": shift.r } as CSSProperties;
}

function pickSummary(pick: DraftPick, explorer: DraftExplorer): string {
  const parts = [`Pick ${pick.pick}`, `round ${pick.round}`, playerLine(pick), pick.pos];
  if (pick.mlb) parts.push(pick.mlb);
  parts.push(`drafted by ${pick.manager}`);
  if (pick.keeper) parts.push("keeper");
  if (pick.path) {
    parts.push(`slot owned by ${pick.path[0]}`);
    const names = tradeNames(pick, explorer.trades);
    if (names.length) parts.push(`${names.join(" and ")} trade`);
  }
  return parts.join(", ");
}

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function visibleSticker(root: HTMLElement | null, pick: number): HTMLElement | null {
  const sticker = root?.querySelector<HTMLElement>(`.board-sticker[data-pick="${pick}"]`);
  if (!sticker || sticker.offsetParent === null) return null;
  const rect = sticker.getBoundingClientRect();
  const frame = sticker.closest(".board-scroll")?.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const inside = (box: { left: number; right: number; top: number; bottom: number }) =>
    x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
  if (!inside({ left: 0, right: innerWidth, top: 0, bottom: innerHeight })) return null;
  return frame && !inside(frame) ? null : sticker;
}

function stickerFlight(card: HTMLElement, sticker: HTMLElement): { start: string; lift: string; end: string } {
  const to = card.getBoundingClientRect();
  const from = sticker.getBoundingClientRect();
  const width = sticker.offsetWidth;
  const height = sticker.offsetHeight;
  const tilt = getComputedStyle(sticker).getPropertyValue("--r").trim() || "0deg";

  const face = sticker.cloneNode(true) as HTMLElement;
  face.removeAttribute("data-lifted");
  face.removeAttribute("aria-label");
  face.tabIndex = -1;
  face.style.width = `${width}px`;
  face.style.height = `${height}px`;
  face.style.transform = `scale(${to.width / width}, ${to.height / height})`;
  card.querySelector(".board-detail-back")?.replaceChildren(face);

  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  const sx = width / to.width;
  const sy = height / to.height;
  return {
    start: `translate(${dx}px, ${dy}px) perspective(1200px) rotate(${tilt}) scale3d(${sx}, ${sy}, ${sx}) rotateY(180deg)`,
    lift: `translate(${dx}px, ${dy - 10}px) perspective(1200px) rotate(0deg) scale3d(${sx * 1.2}, ${sy * 1.2}, ${sx * 1.2}) rotateY(180deg)`,
    end: "translate(0px, 0px) perspective(1200px) rotate(0deg) scale3d(1, 1, 1) rotateY(0deg)",
  };
}

function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M2.5 3.5h11l-4.1 5.1v3.7l-2.8 1.4V8.6L2.5 3.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M8 2.25v7.5M5.25 7.25 8 10l2.75-2.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M3 13.25h10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function MenuCheck() {
  return (
    <svg className="board-menu-check" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path
        d="M2.5 7.25 5.5 10.25 11.5 3.75"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MenuChevron() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M4.5 2.5 8 6 4.5 9.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FilterMenu({
  managers,
  team,
  keepers,
  traded,
  onTeam,
  onKeepers,
  onTraded,
  onClear,
}: {
  managers: readonly string[];
  team: string;
  keepers: boolean;
  traded: boolean;
  onTeam: (manager: string) => void;
  onKeepers: () => void;
  onTraded: () => void;
  onClear: () => void;
}) {
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [teamOpen, setTeamOpen] = useState(false);
  const applied = Number(team !== "") + Number(keepers) + Number(traded);

  function close() {
    setOpen(false);
    setTeamOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  function onMenuKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      buttonRef.current?.focus();
      return;
    }
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("[role^='menuitem']")];
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = event.key === "ArrowDown" ? index + 1 : index - 1;
      items[(next + items.length) % items.length]?.focus();
      return;
    }
    if (event.key === "ArrowRight" && document.activeElement instanceof HTMLElement && document.activeElement.dataset.submenu === "team") {
      event.preventDefault();
      setTeamOpen(true);
      requestAnimationFrame(() => {
        rootRef.current?.querySelector<HTMLElement>("[role='menuitemradio'][aria-checked='true']")?.focus();
      });
      return;
    }
    if (event.key === "ArrowLeft" && teamOpen) {
      event.preventDefault();
      setTeamOpen(false);
      rootRef.current?.querySelector<HTMLElement>("[data-submenu='team']")?.focus();
    }
  }

  return (
    <div className="board-filter" ref={rootRef} onKeyDown={open ? onMenuKey : undefined}>
      <button
        ref={buttonRef}
        type="button"
        className="board-filter-button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      >
        <FilterIcon />
        Filter
        {applied > 0 ? <span className="board-filter-count">{applied}</span> : null}
      </button>
      {open ? (
        <div className="board-menu" id={menuId} role="menu" aria-label="Filter picks">
          <div className="board-team-item" onMouseEnter={() => setTeamOpen(true)}>
            <button
              type="button"
              role="menuitem"
              data-submenu="team"
              aria-haspopup="menu"
              aria-expanded={teamOpen}
              onClick={(event) => {
                if (event.detail === 0) setTeamOpen((value) => !value);
                else setTeamOpen(true);
              }}
            >
              <span className="board-menu-label">Team</span>
              <span className="board-menu-value">{team || "All"}</span>
              <MenuChevron />
            </button>
            {teamOpen ? (
              <div className="board-submenu" role="menu" aria-label="Team">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={team === ""}
                  onClick={() => onTeam("")}
                >
                  {team === "" ? <MenuCheck /> : <span className="board-menu-check" />}
                  All teams
                </button>
                {managers.map((manager) => (
                  <button
                    key={manager}
                    type="button"
                    role="menuitemradio"
                    aria-checked={team === manager}
                    style={teamStyle(manager, managers)}
                    onClick={() => onTeam(manager)}
                  >
                    {team === manager ? <MenuCheck /> : <span className="board-menu-check" />}
                    <span className="board-dot" aria-hidden="true" />
                    {manager}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={keepers}
            onMouseEnter={() => setTeamOpen(false)}
            onClick={onKeepers}
          >
            <span className="board-menu-label">View Keepers</span>
            {keepers ? <MenuCheck /> : null}
          </button>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={traded}
            onMouseEnter={() => setTeamOpen(false)}
            onClick={onTraded}
          >
            <span className="board-menu-label">View Traded Picks</span>
            {traded ? <MenuCheck /> : null}
          </button>
          {applied > 0 ? (
            <>
              <div className="board-menu-rule" role="separator" />
              <button type="button" role="menuitem" className="board-menu-clear" onClick={onClear}>
                Clear filters
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function DraftBoardExplorer({
  explorer,
  place,
  file,
  seasonSlot,
}: {
  explorer: DraftExplorer;
  place: string;
  file?: DraftFile;
  seasonSlot: ReactNode;
}) {
  const [state, setState] = useState<Persisted | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [pulse, setPulse] = useState<{ id: number; nonce: number } | null>(null);
  const current = state ?? INITIAL;
  const closeRef = useRef<HTMLButtonElement>(null);
  const foamRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLElement>(null);
  const closingRef = useRef<Animation | null>(null);
  const closeDetailRef = useRef<() => void>(() => {});
  const openerRef = useRef<HTMLElement | null>(null);
  const keyboardOpen = useRef(false);
  const detailTitleId = useId();
  const filters: DraftFilters = {
    query: current.query,
    team: current.team,
    keepers: current.keepers,
    traded: current.traded,
  };
  const active = filtersActive(filters);
  const stats = boardStats(explorer);
  const matched = explorer.picks.filter((pick) => pickMatches(pick, filters));
  const visibleTrades = explorer.trades.filter((trade) => tradeMatches(trade, explorer.picks, filters));
  const count = resultCount(current.view, active, matched.length, stats.picks, visibleTrades.length, stats.trades);
  const selectedPick = selected == null ? undefined : explorer.picks.find((pick) => pick.pick === selected);

  function patch(partial: Partial<Persisted>) {
    setState((existing) => ({ ...(existing ?? INITIAL), ...partial }));
  }

  function openPick(pick: number, opener: HTMLElement, keyboard: boolean) {
    closingRef.current?.cancel();
    closingRef.current = null;
    openerRef.current = opener;
    keyboardOpen.current = keyboard;
    setSelected(pick);
  }

  function closeDetail() {
    const card = detailRef.current;
    const finish = () => {
      closingRef.current = null;
      flushSync(() => setSelected(null));
      openerRef.current?.focus();
      openerRef.current = null;
    };
    if (closingRef.current) return;
    if (!card || selected == null || reducedMotion()) {
      finish();
      return;
    }
    const running = card.getAnimations().find((animation) => animation.playState === "running");
    let animation: Animation;
    if (running) {
      running.reverse();
      animation = running;
    } else {
      const sticker = visibleSticker(foamRef.current, selected);
      const flight = sticker ? stickerFlight(card, sticker) : null;
      card.dataset.flight = "true";
      animation = flight
        ? card.animate(
            [
              { transform: flight.end, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
              { transform: flight.lift, offset: 0.8, easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
              { transform: flight.start },
            ],
            { duration: 640, fill: "forwards" },
          )
        : card.animate(
            [
              { transform: "none", opacity: 1 },
              { transform: "translateY(12px) scale(0.96)", opacity: 0 },
            ],
            { duration: 160, easing: "ease-in", fill: "forwards" },
          );
    }
    closingRef.current = animation;
    animation.onfinish = finish;
  }
  closeDetailRef.current = closeDetail;

  useLayoutEffect(() => {
    setState(readPersisted(explorer));
  }, [explorer]);

  useLayoutEffect(() => {
    const root = foamRef.current;
    if (!root || current.view !== "board") return;
    const fit = () => {
      root.querySelectorAll<HTMLElement>(".board-sticker-last").forEach((name) => {
        if (name.clientWidth === 0) return;
        let size = 19;
        name.style.fontSize = "19px";
        while (name.scrollWidth > name.clientWidth && size > 11) {
          size -= 0.5;
          name.style.fontSize = `${size}px`;
        }
      });
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(root);
    return () => observer.disconnect();
  }, [current.view, explorer]);

  useEffect(() => {
    if (!state) return;
    localStorage.setItem(storageKey(explorer.season), JSON.stringify(state));
    const hash = `#${state.view}`;
    if (location.hash !== hash) history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
  }, [explorer.season, state]);

  useEffect(() => {
    function onHash() {
      const view = location.hash.slice(1);
      if (!isBoardView(view)) return;
      setState((existing) => {
        const base = existing ?? readPersisted(explorer);
        return base.view === view ? base : { ...base, view };
      });
    }
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [explorer]);

  useEffect(() => {
    if (!keyboardOpen.current || selected == null) return;
    keyboardOpen.current = false;
    closeRef.current?.focus();
  }, [selected]);

  useLayoutEffect(() => {
    const card = detailRef.current;
    if (selected == null || !card || reducedMotion()) return;
    const sticker = visibleSticker(foamRef.current, selected);
    if (!sticker) return;
    card.dataset.flight = "true";
    const flight = stickerFlight(card, sticker);
    card.animate(
      [
        { transform: flight.start, easing: "cubic-bezier(0.2, 0, 0.2, 1)" },
        { transform: flight.lift, offset: 0.2, easing: "cubic-bezier(0.45, 0, 0.15, 1.04)" },
        { transform: flight.end },
      ],
      { duration: 820 },
    );
  }, [selected]);

  useEffect(() => {
    if (selected == null) return;
    function onKey(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      closeDetailRef.current();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected]);

  useEffect(() => {
    if (!pulse || current.view !== "trades") return;
    const node = document.getElementById(`board-trade-${pulse.id}`);
    const heading = node?.querySelector("h3");
    if (!node || !(heading instanceof HTMLElement)) return;
    node.classList.add("is-pulse");
    node.scrollIntoView({ block: "center" });
    heading.focus();
    const timer = window.setTimeout(() => node.classList.remove("is-pulse"), 1800);
    return () => window.clearTimeout(timer);
  }, [pulse, current.view]);

  function sortBy(key: SortKey) {
    patch({
      sort: key,
      direction: current.sort === key && current.direction === "asc" ? "desc" : "asc",
    });
  }

  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    const tabs = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("[role=tab]")];
    const index = tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    const tab = tabs[next];
    const view = tab?.dataset.view;
    if (!tab || !view || !isBoardView(view)) return;
    patch({ view });
    tab.focus();
  }

  return (
    <div className="board-explorer">
      <header className="board-head">
        <div className="board-head-row">
          <h2>
            {explorer.season} Draft Board
            {file ? (
              <a className="board-download" href={file.href} download={file.name}>
                <DownloadIcon />
                <span className="sr-only">
                  Download {explorer.season} draft board ({file.name}, {file.kind}, {file.size})
                </span>
              </a>
            ) : null}
          </h2>
          {seasonSlot}
        </div>
        <p className="board-lede">
          Fantasy Baseballers Anonymous
          {place ? ` · ${place}` : ""} · {stats.teams} teams, {stats.rounds}-round snake draft
        </p>
      </header>

      <div className="board-bar">
        <div className="board-bar-row">
        <div className="board-tabs" role="tablist" aria-label="Draft board views" onKeyDown={onTabKey}>
          {BOARD_VIEWS.map((view) => {
            const isSelected = current.view === view;
            return (
              <button
                key={view}
                type="button"
                role="tab"
                id={`board-tab-${view}`}
                data-view={view}
                aria-selected={isSelected}
                aria-controls={`board-view-${view}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => patch({ view })}
              >
                {VIEW_LABEL[view]}
              </button>
            );
          })}
        </div>
        <div className="board-controls">
          <SearchBar
            value={current.query}
            placeholder="Search players..."
            label="Search players"
            onChange={(query) => patch({ query })}
          />
          <FilterMenu
            managers={explorer.managers}
            team={current.team}
            keepers={current.keepers}
            traded={current.traded}
            onTeam={(manager) => patch({ team: manager })}
            onKeepers={() => patch({ keepers: !current.keepers })}
            onTraded={() => patch({ traded: !current.traded })}
            onClear={() => patch({ team: "", keepers: false, traded: false })}
          />
          <span className="sr-only" aria-live="polite">
            {count}
          </span>
        </div>
        </div>
      </div>

      <section
        className="board-view"
        id="board-view-board"
        role="tabpanel"
        aria-labelledby="board-tab-board"
        hidden={current.view !== "board"}
      >
        <div className="board-scroll" tabIndex={0} aria-label="Draft board, scroll for more rounds">
          <div className="board-foam" ref={foamRef}>
          <table className="board-grid">
            <caption className="sr-only">
              {explorer.season} draft board. Each sticker is the player taken with that slot. Sticker color is the
              player&apos;s position. Columns stay in round 1 order, and even rounds were picked from right to left.
            </caption>
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Round</span>
                </th>
                {explorer.managers.map((manager, index) => (
                  <th key={manager} scope="col">
                    <div className="board-head-card" style={{ ...teamStyle(manager, explorer.managers), "--r": headerTilt(index) } as CSSProperties}>
                      <span className="board-manager">
                        <span className="board-dot" aria-hidden="true" />
                        {manager}
                      </span>
                      <span className="sr-only">Slot {index + 1}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {boardRows(explorer).map((row) => (
                <tr key={row.round}>
                  <th scope="row" className="board-round">
                    {row.round}
                    <i aria-hidden="true">{row.direction === "forward" ? "→" : "←"}</i>
                    <span className="sr-only">
                      {row.direction === "forward" ? ", picked left to right" : ", picked right to left"}
                    </span>
                  </th>
                  {row.picks.map((pick) => {
                    const on = active && pickMatches(pick, filters) && current.team !== "";
                    const off = active && !pickMatches(pick, filters);
                    const name = stickerName(pick.player);
                    return (
                      <td key={pick.pick}>
                        <button
                          type="button"
                          className="board-sticker"
                          style={stickerStyle(pick, explorer.managers)}
                          data-pick={pick.pick}
                          data-pos={pick.pos}
                          data-lifted={selected === pick.pick ? "true" : undefined}
                          data-on={on ? "true" : "false"}
                          data-off={off ? "true" : "false"}
                          aria-label={pickSummary(pick, explorer)}
                          onClick={(event) => openPick(pick.pick, event.currentTarget, event.detail === 0)}
                        >
                          <span className="board-sticker-top" aria-hidden="true">
                            <b>{pick.pos}</b>
                            <span className="board-sticker-first">{name.first}</span>
                            <span className="board-sticker-mlb">{pick.mlb}</span>
                          </span>
                          <span className="board-sticker-last" aria-hidden="true">{name.last}</span>
                          {pick.keeper ? <span className="board-stamp">K</span> : null}
                          {pick.path ? (
                            <span className="board-sticky">
                              <span className="board-dot" aria-hidden="true" />
                              {pick.manager}
                            </span>
                          ) : null}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </section>

      <section
        className="board-view"
        id="board-view-teams"
        role="tabpanel"
        aria-labelledby="board-tab-teams"
        hidden={current.view !== "teams"}
      >
        <div className="board-cards">
          {explorer.managers.map((manager) => {
            const roster = rosterFor(explorer, manager);
            const dealt = dealtFor(explorer, manager);
            if (current.team && current.team !== manager) return null;
            return (
              <article key={manager} className="board-team-card" style={teamStyle(manager, explorer.managers)}>
                <h3>
                  <span className="board-dot" aria-hidden="true" />
                  {manager}
                </h3>
                <div className="board-team-stats">
                  <span>
                    <b>{roster.length}</b>
                    picks
                  </span>
                  <span>
                    <b>{roster.filter((pick) => pick.keeper).length}</b>
                    keepers
                  </span>
                  <span>
                    <b>{roster.filter((pick) => pick.path).length}</b>
                    acquired
                  </span>
                  <span>
                    <b>{dealt.length}</b>
                    dealt
                  </span>
                </div>
                <ol>
                  {roster.map((pick) => (
                    <li key={pick.pick}>
                      <button
                        type="button"
                        className={active && !pickMatches(pick, filters) ? "board-roster-row is-off" : "board-roster-row"}
                        onClick={(event) => openPick(pick.pick, event.currentTarget, event.detail === 0)}
                      >
                        <span className="board-slot">{slotLabel(pick)}</span>
                        <span className="board-player">{playerLine(pick)}</span>
                        {pick.keeper ? <span className="board-k">K</span> : null}
                        {pick.path ? (
                          <span className="board-via" style={teamStyle(pick.path[0] ?? pick.manager, explorer.managers)}>
                            from {pick.path[0]}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ol>
                {dealt.length ? (
                  <p className="board-lost">
                    Own slots used by others: {dealt.map((pick) => `#${pick.pick} (${pick.manager})`).join(", ")}
                  </p>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>

      <section
        className="board-view"
        id="board-view-trades"
        role="tabpanel"
        aria-labelledby="board-tab-trades"
        hidden={current.view !== "trades"}
      >
        <p className="board-note">
          Each trade is named after its headline player, as in the league sheet. A pick shows who it moved from and who
          ended up making it.
        </p>
        {visibleTrades.length === 0 ? <p className="archive-empty">No trades match.</p> : null}
        <div className="board-cards">
          {explorer.trades.map((trade) => {
            if (!visibleTrades.includes(trade)) return null;
            return (
              <article key={trade.id} id={`board-trade-${trade.id}`} className="board-trade">
                <h3 tabIndex={-1}>{trade.name} trade</h3>
                <div className="board-parties">
                  {trade.teams.map((manager) => (
                    <span key={manager} style={teamStyle(manager, explorer.managers)}>
                      <span className="board-dot" aria-hidden="true" />
                      {manager}
                    </span>
                  ))}
                </div>
                {trade.moves.map((move) => {
                  const pick = explorer.picks.find((item) => item.pick === move.pick);
                  return (
                    <div key={`${trade.id}-${move.pick}-${move.to}`} className="board-move">
                      <span className="board-move-no">#{move.pick}</span>
                      <span className="board-move-route">
                        Round {pick?.round}: {move.from} → {move.to}
                      </span>
                      <span className="board-move-player">
                        {pick ? playerLine(pick) : "Pick"}
                        {pick?.keeper ? " (keeper)" : ""}
                      </span>
                    </div>
                  );
                })}
              </article>
            );
          })}
        </div>
      </section>

      <section
        className="board-view"
        id="board-view-list"
        role="tabpanel"
        aria-labelledby="board-tab-list"
        hidden={current.view !== "list"}
      >
        {active && matched.length === 0 ? <p className="archive-empty">No picks match.</p> : null}
        <div className="board-scroll">
          <table className="board-list">
            <caption className="sr-only">Every pick in the {explorer.season} draft. Choose a column to sort.</caption>
            <thead>
              <tr>
                <th
                  scope="col"
                  aria-sort={current.sort === "pick" ? (current.direction === "asc" ? "ascending" : "descending") : "none"}
                >
                  <button type="button" className="board-sort" onClick={() => sortBy("pick")}>
                    Pick
                    {current.sort === "pick" ? <span aria-hidden="true">{current.direction === "asc" ? " ↑" : " ↓"}</span> : null}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={current.sort === "round" ? (current.direction === "asc" ? "ascending" : "descending") : "none"}
                >
                  <button type="button" className="board-sort" onClick={() => sortBy("round")}>
                    Round
                    {current.sort === "round" ? <span aria-hidden="true">{current.direction === "asc" ? " ↑" : " ↓"}</span> : null}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={current.sort === "manager" ? (current.direction === "asc" ? "ascending" : "descending") : "none"}
                >
                  <button type="button" className="board-sort" onClick={() => sortBy("manager")}>
                    Team
                    {current.sort === "manager" ? <span aria-hidden="true">{current.direction === "asc" ? " ↑" : " ↓"}</span> : null}
                  </button>
                </th>
                <th
                  scope="col"
                  aria-sort={current.sort === "player" ? (current.direction === "asc" ? "ascending" : "descending") : "none"}
                >
                  <button type="button" className="board-sort" onClick={() => sortBy("player")}>
                    Player
                    {current.sort === "player" ? <span aria-hidden="true">{current.direction === "asc" ? " ↑" : " ↓"}</span> : null}
                  </button>
                </th>
                <th scope="col">Keeper</th>
                <th
                  scope="col"
                  aria-sort={current.sort === "from" ? (current.direction === "asc" ? "ascending" : "descending") : "none"}
                >
                  <button type="button" className="board-sort" onClick={() => sortBy("from")}>
                    Pick from
                    {current.sort === "from" ? <span aria-hidden="true">{current.direction === "asc" ? " ↑" : " ↓"}</span> : null}
                  </button>
                </th>
                <th scope="col">Trade</th>
              </tr>
            </thead>
            <tbody>
              {sortPicks(explorer.picks, current.sort, current.direction).map((pick) => {
                if (active && !pickMatches(pick, filters)) return null;
                const names = tradeNames(pick, explorer.trades).join(" + ");
                return (
                  <tr
                    key={pick.pick}
                    tabIndex={0}
                    onClick={(event) => openPick(pick.pick, event.currentTarget, event.detail === 0)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      openPick(pick.pick, event.currentTarget, true);
                    }}
                  >
                    <td data-label="Pick">#{pick.pick}</td>
                    <td data-label="Round">{slotLabel(pick)}</td>
                    <td data-label="Team" style={teamStyle(pick.manager, explorer.managers)}>
                      <span className="board-dot" aria-hidden="true" />
                      {pick.manager}
                    </td>
                    <td data-label="Player">{playerLine(pick)}</td>
                    <td data-label="Keeper">{pick.keeper ? <span className="board-k">K</span> : null}</td>
                    <td data-label="Pick from">{pick.path?.[0] ?? ""}</td>
                    <td data-label="Trade">{names}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {selectedPick ? (
      <aside
        key={selectedPick.pick}
        ref={detailRef}
        className="board-detail"
        role="dialog"
        aria-modal="false"
        aria-labelledby={detailTitleId}
        style={teamStyle(selectedPick.manager, explorer.managers)}
      >
            <div className="board-detail-back" aria-hidden="true" inert />
            <button ref={closeRef} type="button" className="board-detail-close" aria-label="Close" onClick={closeDetail}>
              ×
            </button>
            <p id={detailTitleId} className="board-detail-name">
              {selectedPick.player}
              {selectedPick.mlb ? <small> ({selectedPick.mlb})</small> : null}
            </p>
            <dl>
              <dt>Pick</dt>
              <dd>
                #{selectedPick.pick} (round {selectedPick.round}, pick {selectedPick.slot})
              </dd>
              <dt>Drafted by</dt>
              <dd>{selectedPick.manager}</dd>
              {selectedPick.keeper ? (
                <>
                  <dt>Keeper</dt>
                  <dd>Yes, kept with this round&apos;s pick</dd>
                </>
              ) : null}
              {selectedPick.path ? (
                <>
                  <dt>Slot owner</dt>
                  <dd>{selectedPick.path[0]}</dd>
                  <dt>Route</dt>
                  <dd>{selectedPick.path.join(" → ")}</dd>
                  <dt>Trade</dt>
                  <dd>{tradeNames(selectedPick, explorer.trades).join(" + ")}</dd>
                </>
              ) : null}
            </dl>
            {selectedPick.tradeIds.length ? (
              <button
                type="button"
                className="board-go"
                onClick={() => {
                  const id = selectedPick.tradeIds[0];
                  if (id == null) return;
                  patch({ view: "trades", query: "", team: "", keepers: false, traded: false });
                  setSelected(null);
                  setPulse({ id, nonce: Date.now() });
                }}
              >
                See the trade
              </button>
            ) : null}
            <button type="button" className="board-go" onClick={() => patch({ team: selectedPick.manager })}>
              Highlight {selectedPick.manager}
            </button>
      </aside>
      ) : null}
    </div>
  );
}
