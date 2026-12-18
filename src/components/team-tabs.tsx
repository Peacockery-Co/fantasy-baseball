"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";

const TABS = [
  { id: "stats", label: "Stats" },
  { id: "schedule", label: "Schedule" },
  { id: "eligibility", label: "Eligibility" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function TeamTabs({
  seasonLabel,
  stats,
  schedule,
  eligibility,
}: {
  seasonLabel: string;
  stats: ReactNode;
  schedule: ReactNode;
  eligibility: ReactNode;
}) {
  const [tab, setTab] = useState<TabId>("stats");
  const panels: Record<TabId, ReactNode> = { stats, schedule, eligibility };

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % TABS.length
        : event.key === "ArrowLeft"
          ? (index - 1 + TABS.length) % TABS.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? TABS.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    const id = TABS[next].id;
    setTab(id);
    document.getElementById(`mt-tab-${id}`)?.focus();
  }

  return (
    <section className="mt-board" aria-label="Roster">
      <div className="mt-tabbar">
        <div role="tablist" aria-label="Team views">
          {TABS.map((item, index) => {
            const selected = tab === item.id;
            return (
              <button
                key={item.id}
                id={`mt-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`mt-panel-${item.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setTab(item.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="mt-season" hidden={tab !== "stats"}>
          Show stats <strong>{seasonLabel}</strong>
        </p>
      </div>
      {TABS.map((item) => (
        <div
          key={item.id}
          id={`mt-panel-${item.id}`}
          role="tabpanel"
          aria-labelledby={`mt-tab-${item.id}`}
          hidden={tab !== item.id}
        >
          {panels[item.id]}
        </div>
      ))}
    </section>
  );
}
