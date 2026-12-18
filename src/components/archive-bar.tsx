"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  ARCHIVE_TABS,
  ARCHIVE_TAB_LABEL,
  WINNER_OPTIONS,
  archiveQueryKey,
  archiveTabHref,
  type ArchiveQuery,
  type ArchiveTab,
} from "@/lib/archive-query";

const DEFAULTS: Record<string, string> = {
  tab: "home",
  span: "all",
  category: "all",
  award: "all",
  order: "season",
  group: "season",
  show: "all",
  season: "all",
  manager: "all",
  team: "all",
};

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

function withCurrent(options: { value: string; label: string }[], current: string) {
  if (options.some((option) => option.value === current)) return options;
  return [{ value: current, label: current }, ...options];
}

function Pill({
  name,
  label,
  value,
  options,
}: {
  name: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[] | { value: string; label: string }[];
}) {
  const list = withCurrent([...options], value);
  const current = list.find((option) => option.value === value) ?? list[0];
  return (
    <label className="archive-pill">
      <span aria-hidden="true">{current.label}</span>
      <Chevron />
      <select name={name} defaultValue={value} aria-label={label}>
        {list.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ArchiveTabs({ query }: { query: ArchiveQuery }) {
  const router = useRouter();
  const listRef = useRef<HTMLElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const chosen = useRef<ArchiveTab | null>(null);
  const [selected, setSelected] = useState(query.tab);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  function measure(tab: HTMLElement) {
    const list = listRef.current;
    if (!list) return { x: 0, width: 0 };
    const listBox = list.getBoundingClientRect();
    const scale = listBox.width / list.offsetWidth || 1;
    const box = tab.getBoundingClientRect();
    return {
      x: (box.left - listBox.left) / scale + list.scrollLeft,
      width: box.width / scale,
    };
  }

  function place(tab: HTMLElement, instant: boolean) {
    const line = lineRef.current;
    if (!line) return;
    const { x, width } = measure(tab);
    const radius = width > 0 ? 3 / width : 0;
    if (instant) line.style.transition = "none";
    line.style.transform = `translateX(${x}px) scaleX(${width})`;
    line.style.borderTopLeftRadius = `${radius}px 3px`;
    line.style.borderTopRightRadius = `${radius}px 3px`;
    if (instant) {
      void line.offsetWidth;
      line.style.transition = "";
    }
  }

  function choose(tab: ArchiveTab, tabEl: HTMLElement, animate: boolean) {
    if (tab === selectedRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const instant = !animate || reduce;
    chosen.current = tab;
    selectedRef.current = tab;
    setSelected(tab);
    place(tabEl, instant);
    if (instant) tabEl.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>(`[data-tab="${query.tab}"]`);
    if (!list || !current) return;
    if (!list.hasAttribute("data-ready")) {
      place(current, true);
      list.setAttribute("data-ready", "");
      return;
    }
    if (chosen.current) {
      if (query.tab === chosen.current) chosen.current = null;
      return;
    }
    selectedRef.current = query.tab;
    setSelected(query.tab);
    place(current, true);
  }, [query.tab]);

  useEffect(() => {
    const list = listRef.current;
    const line = lineRef.current;
    if (!list || !line) return;
    const observer = new ResizeObserver(() => {
      const current = list.querySelector<HTMLElement>('[aria-selected="true"]');
      if (current) place(current, line.getAnimations().length === 0);
    });
    observer.observe(list);
    for (const tab of list.querySelectorAll("[data-tab]")) observer.observe(tab);
    void document.fonts?.ready.then(() => {
      const current = list.querySelector<HTMLElement>('[aria-selected="true"]');
      if (current) place(current, true);
    });
    return () => observer.disconnect();
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const tabs = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>("[data-tab]")];
    const index = Math.max(0, tabs.findIndex((tab) => tab.dataset.tab === selectedRef.current));
    let next: number | undefined;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    const tabEl = tabs[next];
    const tab = tabEl?.dataset.tab as ArchiveTab | undefined;
    if (!tabEl || !tab || tab === selectedRef.current) return;
    choose(tabEl.dataset.tab as ArchiveTab, tabEl, false);
    router.push(archiveTabHref(tab, query), { scroll: false });
  }

  return (
    <nav
      ref={listRef}
      className="archive-tabs"
      aria-label="Managers, career, awards, winners, and trades"
      role="tablist"
      onKeyDown={onKeyDown}
    >
      {ARCHIVE_TABS.map((tab) => {
        const label = ARCHIVE_TAB_LABEL[tab];
        const isSelected = selected === tab;
        return (
          <Link
            key={tab}
            id={`archive-tab-${tab}`}
            href={archiveTabHref(tab, query)}
            scroll={false}
            role="tab"
            data-tab={tab}
            aria-selected={isSelected}
            aria-controls="archive-panel"
            tabIndex={isSelected ? 0 : -1}
            onClick={(event) => {
              if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
              choose(tab, event.currentTarget, true);
            }}
          >
            <span className="archive-tab-label" data-text={label}>
              <span>{label}</span>
            </span>
          </Link>
        );
      })}
      <span ref={lineRef} className="archive-tabs-line" aria-hidden="true" />
    </nav>
  );
}

function WinnerSwitch({ value }: { value: string }) {
  const selected = WINNER_OPTIONS.some((option) => option.value === value) ? value : "champions";
  return (
    <fieldset className="archive-view winner-switch">
      <legend className="sr-only">Results</legend>
      <div className="archive-segment">
        {WINNER_OPTIONS.map((option) => (
          <label key={option.value}>
            <input type="radio" name="show" value={option.value} defaultChecked={selected === option.value} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ArchiveBar({
  query,
  seasons,
  managers,
  currentSeason,
}: {
  query: ArchiveQuery;
  seasons: number[];
  managers: string[];
  currentSeason: number | null;
}) {
  const router = useRouter();
  const seasonOptions = [
    { value: "all", label: "All Seasons" },
    ...seasons.map((season) => ({ value: String(season), label: `Season ${season}` })),
  ];
  const managerOptions = [
    { value: "all", label: "All Managers" },
    ...managers.map((manager) => ({ value: manager, label: manager })),
  ];

  function apply(form: HTMLFormElement) {
    const defaults: Record<string, string> = {
      ...DEFAULTS,
      season: query.tab === "awards" || query.tab === "winners" || currentSeason == null ? "all" : String(currentSeason),
      show: query.tab === "winners" ? "champions" : "all",
    };
    const params = new URLSearchParams();
    for (const [key, raw] of new FormData(form).entries()) {
      if (typeof raw !== "string" || raw === defaults[key]) continue;
      params.set(key, raw);
    }
    const next = params.toString();
    router.push(next ? `/records?${next}` : "/records", { scroll: false });
  }

  return (
    <form
      className="archive-bar"
      method="get"
      action="/records"
      onSubmit={(event) => {
        event.preventDefault();
        apply(event.currentTarget);
      }}
      onChange={(event) => apply(event.currentTarget)}
    >
      <input type="hidden" name="tab" value={query.tab} />
      <div className="archive-top">
        <ArchiveTabs query={query} />
      </div>
      {query.tab === "home" ? null : (
        <div className="archive-pills" data-layout={query.tab === "winners" ? "split" : undefined} key={archiveQueryKey(query)}>
          {query.tab === "winners" ? <WinnerSwitch key={query.show} value={query.show} /> : null}
          <div className="archive-filters">
            {query.tab === "awards" ? (
              <input type="hidden" name="season" value={query.season} />
            ) : (
              <Pill name="season" label="Season" value={query.season} options={seasonOptions} />
            )}
            <Pill name="manager" label="Manager" value={query.manager} options={managerOptions} />
          </div>
        </div>
      )}
      <button type="submit" className="sr-only">
        Apply filters
      </button>
    </form>
  );
}

