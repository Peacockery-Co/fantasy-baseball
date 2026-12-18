"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { DRAFT_TABS, DRAFT_TAB_LABEL, draftTabHref, type DraftTab } from "@/lib/drafts";

export function DraftTabs({ tab }: { tab: DraftTab }) {
  const router = useRouter();
  const listRef = useRef<HTMLElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);
  const chosen = useRef<DraftTab | null>(null);
  const [selected, setSelected] = useState(tab);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  function measure(item: HTMLElement) {
    const list = listRef.current;
    if (!list) return { x: 0, width: 0 };
    const listBox = list.getBoundingClientRect();
    const scale = listBox.width / list.offsetWidth || 1;
    const box = item.getBoundingClientRect();
    return {
      x: (box.left - listBox.left) / scale + list.scrollLeft,
      width: box.width / scale,
    };
  }

  function place(item: HTMLElement, instant: boolean) {
    const line = lineRef.current;
    if (!line) return;
    const { x, width } = measure(item);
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

  function choose(next: DraftTab, item: HTMLElement, animate: boolean) {
    if (next === selectedRef.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const instant = !animate || reduce;
    chosen.current = next;
    selectedRef.current = next;
    setSelected(next);
    place(item, instant);
    if (instant) item.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>(`[data-tab="${tab}"]`);
    if (!list || !current) return;
    if (!list.hasAttribute("data-ready")) {
      place(current, true);
      list.setAttribute("data-ready", "");
      return;
    }
    if (chosen.current) {
      if (tab === chosen.current) chosen.current = null;
      return;
    }
    selectedRef.current = tab;
    setSelected(tab);
    place(current, true);
  }, [tab]);

  useEffect(() => {
    const list = listRef.current;
    const line = lineRef.current;
    if (!list || !line) return;
    const observer = new ResizeObserver(() => {
      const current = list.querySelector<HTMLElement>('[aria-selected="true"]');
      if (current) place(current, line.getAnimations().length === 0);
    });
    observer.observe(list);
    for (const item of list.querySelectorAll("[data-tab]")) observer.observe(item);
    void document.fonts?.ready.then(() => {
      const current = list.querySelector<HTMLElement>('[aria-selected="true"]');
      if (current) place(current, true);
    });
    return () => observer.disconnect();
  }, []);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const tabs = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>("[data-tab]")];
    const index = Math.max(0, tabs.findIndex((item) => item.dataset.tab === selectedRef.current));
    let next: number | undefined;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    const item = tabs[next];
    const nextTab = item?.dataset.tab as DraftTab | undefined;
    if (!item || !nextTab || nextTab === selectedRef.current) return;
    choose(nextTab, item, false);
    router.push(draftTabHref(nextTab), { scroll: false });
  }

  return (
    <nav
      ref={listRef}
      className="archive-tabs"
      aria-label="Draft day and draft board"
      role="tablist"
      onKeyDown={onKeyDown}
    >
      {DRAFT_TABS.map((item) => {
        const label = DRAFT_TAB_LABEL[item];
        const isSelected = selected === item;
        return (
          <Link
            key={item}
            id={`draft-tab-${item}`}
            href={draftTabHref(item)}
            scroll={false}
            role="tab"
            data-tab={item}
            aria-selected={isSelected}
            aria-controls="draft-panel"
            tabIndex={isSelected ? 0 : -1}
            onClick={(event) => {
              if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
              choose(item, event.currentTarget, true);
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
