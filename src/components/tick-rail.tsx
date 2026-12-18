"use client";

import { useEffect, useRef, type ReactNode } from "react";

const RADIUS = 3;
const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const TEXT_OUT = 120;
const TEXT_IN = 180;
const SHIFT = 4;
const BLUR = 3;
const OPEN_DELAY = 80;
const SIDEWAYS = 2;
const CLOSE_DELAY = 120;
const WARM = 400;
const FADE_OUT = 120;
const TOUCH_ECHO = 50;
const READ_LINE = 0.3;
const SCROLL_SETTLE = 150;

export type TickItem = {
  id: string;
  title: string;
  description: string;
};

function bindTickRail(root: HTMLElement): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  const rail = root.querySelector<HTMLElement>("[data-rail]");
  const card = root.querySelector<HTMLElement>("[data-card]");
  const box = root.querySelector<HTMLElement>("[data-card-box]");
  const ticks = [...root.querySelectorAll<HTMLAnchorElement>("[data-tick]")];
  const bars = ticks.map((tick) => tick.querySelector<HTMLElement>("[data-line]"));
  const targets = ticks.map((tick) => document.getElementById(decodeURIComponent(tick.hash.slice(1))));
  if (!rail || !card || !box || !ticks.length || bars.some((bar) => !bar) || targets.some((section) => !section)) {
    return () => controller.abort();
  }
  const lines = bars as HTMLElement[];
  const sections = targets as HTMLElement[];
  const scroller = root.querySelector<HTMLElement>("[data-scroll]");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const previews = ticks.map((tick) => ({
    title: tick.textContent?.trim() ?? "",
    text: (tick.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent?.trim() ?? "")
      .join(" "),
  }));
  let hovered: number | null = null;
  let pointer: number | null = null;
  let overCard = false;
  let pinned: number | null = null;
  let focused: number | null = null;
  let pressedWith: string | null = null;
  let dismissed = false;
  let shown: number | null = null;
  let lastShown: number | null = null;
  let closedInstantly = false;
  let current = Math.max(0, ticks.findIndex((tick) => tick.hasAttribute("aria-current")));
  let closedAt = -Infinity;
  let openTimer = 0;
  let closeTimer = 0;
  let lastX: number | null = null;
  let touchEndedAt = -Infinity;
  let viaCard = false;
  const tabindexAdded = sections.filter((section) => !section.hasAttribute("tabindex"));
  for (const section of tabindexAdded) section.setAttribute("tabindex", "-1");

  const anchor = () => hovered ?? (overCard ? shown : null) ?? pinned ?? focused;
  const lit = () => (dismissed ? null : anchor());
  const scaleY = () => root.getBoundingClientRect().height / root.offsetHeight || 1;
  const top = (element: HTMLElement) =>
    (element.getBoundingClientRect().top - root.getBoundingClientRect().top) / scaleY() - root.clientTop;
  const style = getComputedStyle(root);
  const read = (name: string, fallback: number) => {
    const value = parseFloat(style.getPropertyValue(name));
    return Number.isNaN(value) ? fallback : value;
  };
  const restScale = read("--tkr-rest", 1 / 3);
  const currentScale = read("--tkr-current", 2 / 3);
  const weight = (distance: number) => {
    const t = Math.min(distance / RADIUS, 1);
    return (1 + Math.cos(Math.PI * t)) / 2;
  };
  const render = (instant: boolean) => {
    root.toggleAttribute("data-instant", instant || reduceMotion.matches);
    const size = ticks[0].offsetHeight;
    if (!size) return;
    const center = hovered !== null && pointer !== null ? pointer / size - 0.5 : anchor();
    ticks.forEach((tick, i) => {
      const falloff = center === null ? restScale : restScale + (1 - restScale) * weight(Math.abs(i - center));
      const scale = i === current ? Math.max(falloff, currentScale) : falloff;
      lines[i].style.transform = `scaleX(${scale})`;
      tick.toggleAttribute("data-lit", i === lit());
    });
  };
  const reveal = (tick: HTMLElement) => {
    if (rail.scrollHeight <= rail.clientHeight) return;
    const offset = top(tick) - top(rail) - rail.clientTop;
    if (offset < 8) rail.scrollTop += offset - 8;
    else if (offset + tick.offsetHeight > rail.clientHeight - 8) {
      rail.scrollTop += offset + tick.offsetHeight - rail.clientHeight + 8;
    }
  };
  const setCurrent = (index: number) => {
    current = index;
    ticks.forEach((tick, i) => {
      if (i === index) tick.setAttribute("aria-current", "location");
      else tick.removeAttribute("aria-current");
    });
    reveal(ticks[index]);
  };
  const boxInsets = () => {
    const { paddingTop, paddingBottom, borderTopWidth, borderBottomWidth } = getComputedStyle(box);
    return [paddingTop, paddingBottom, borderTopWidth, borderBottomWidth].reduce((sum, value) => sum + parseFloat(value), 0);
  };
  const face = (index: number) => {
    const element = document.createElement("div");
    element.className = "tkr-face";
    element.setAttribute("data-face", "");
    const title = document.createElement("p");
    title.className = "tkr-face-title";
    title.textContent = previews[index].title;
    const text = document.createElement("p");
    text.className = "tkr-face-text";
    text.textContent = previews[index].text;
    element.append(title, text);
    return element;
  };
  const swap = (index: number, direction: number, animate: boolean) => {
    const leaving = [...box.querySelectorAll<HTMLElement>("[data-face]:not([data-leaving])")];
    const next = face(index);
    box.append(next);
    const height = next.offsetHeight + boxInsets();
    if (!animate) {
      for (const old of box.querySelectorAll("[data-face]")) if (old !== next) old.remove();
      return height;
    }
    const away = (sign: number) => ({
      opacity: 0,
      transform: `translateY(${sign * SHIFT}px)`,
      filter: `blur(${BLUR}px)`,
    });
    for (const old of leaving) {
      old.setAttribute("data-leaving", "");
      for (const animation of old.getAnimations()) {
        animation.commitStyles();
        animation.cancel();
      }
      old.animate([away(direction)], { duration: TEXT_OUT, easing: EASE, fill: "forwards" }).finished.then(
        () => old.remove(),
        () => undefined,
      );
    }
    next.animate([away(-direction), { opacity: 1, transform: "none", filter: "blur(0px)" }], {
      duration: TEXT_IN,
      easing: EASE,
    });
    return height;
  };
  const without = (attribute: string | null, change: () => void) => {
    if (attribute) card.setAttribute(attribute, "");
    change();
    if (!attribute) return;
    void card.offsetWidth;
    card.removeAttribute(attribute);
  };
  const place = (index: number, needed: number) => {
    const tick = ticks[index];
    const height = Math.min(needed, root.clientHeight - 16);
    const middle = top(tick) + tick.offsetHeight / 2;
    const y = Math.max(Math.min(middle - height / 2, root.clientHeight - height - 8), 8);
    card.style.transform = `translateY(${Math.round(y)}px)`;
    box.style.height = `${height}px`;
  };
  const show = (index: number, instant: boolean) => {
    if (index === shown) return;
    const since = performance.now() - closedAt;
    const from = shown ?? (since < FADE_OUT && !closedInstantly ? lastShown : null);
    const still = instant || reduceMotion.matches || (from === null && since < WARM);
    const direction = from === null || index > from ? 1 : -1;
    const height = swap(index, direction, from !== null && from !== index && !still);
    without(still ? "data-instant" : from === null ? "data-jump" : null, () => {
      place(index, height);
      card.setAttribute("data-showing", "");
    });
    shown = index;
  };
  const hide = (instant: boolean) => {
    if (shown === null) return;
    lastShown = shown;
    shown = null;
    overCard = false;
    closedAt = performance.now();
    closedInstantly = instant || reduceMotion.matches;
    without(closedInstantly ? "data-instant" : null, () => card.removeAttribute("data-showing"));
  };
  const arm = () => {
    clearTimeout(openTimer);
    openTimer = window.setTimeout(() => {
      openTimer = 0;
      const latest = lit();
      if (latest !== null) show(latest, false);
    }, OPEN_DELAY);
  };
  const update = (instant: boolean) => {
    render(instant);
    const next = lit();
    clearTimeout(closeTimer);
    if (next === null) {
      clearTimeout(openTimer);
      openTimer = 0;
      if (shown !== null) {
        if (instant) hide(true);
        else closeTimer = window.setTimeout(() => hide(false), CLOSE_DELAY);
      }
      return;
    }
    if (shown !== null) return show(next, instant);
    if (openTimer) return;
    const warm = performance.now() - closedAt < WARM;
    if (instant || warm || pinned !== null) return show(next, instant);
    arm();
  };
  const dismiss = () => {
    dismissed = true;
    pinned = null;
    update(true);
  };

  rail.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse" || performance.now() - touchEndedAt < TOUCH_ECHO) return;
      const sideways = lastX !== null && Math.abs(event.clientX - lastX) >= SIDEWAYS;
      lastX = event.clientX;
      if (sideways && openTimer) arm();
      const y = (event.clientY - ticks[0].getBoundingClientRect().top) / scaleY();
      const row = Math.floor(y / ticks[0].offsetHeight);
      const next = row >= 0 && row < ticks.length ? row : null;
      pointer = next === null ? null : y;
      if (next === hovered) return render(false);
      hovered = next;
      dismissed = false;
      update(false);
    },
    { signal },
  );
  rail.addEventListener(
    "pointerleave",
    (event) => {
      if (event.pointerType !== "mouse") return;
      hovered = null;
      pointer = null;
      lastX = null;
      update(false);
    },
    { signal },
  );
  card.addEventListener(
    "pointerenter",
    (event) => {
      if (event.pointerType !== "mouse" || shown === null || performance.now() - touchEndedAt < TOUCH_ECHO) return;
      overCard = true;
      update(false);
    },
    { signal },
  );
  card.addEventListener(
    "pointerleave",
    (event) => {
      if (event.pointerType !== "mouse" || !overCard) return;
      overCard = false;
      update(false);
    },
    { signal },
  );
  card.addEventListener(
    "click",
    () => {
      if (shown === null) return;
      viaCard = true;
      ticks[shown].click();
      viaCard = false;
    },
    { signal },
  );
  card.addEventListener(
    "wheel",
    (event) => {
      if (!scroller) return;
      event.preventDefault();
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? scroller.clientHeight : 1;
      scroller.scrollBy({ top: event.deltaY * unit });
    },
    { passive: false, signal },
  );
  rail.addEventListener(
    "focusin",
    (event) => {
      const index = ticks.indexOf(event.target as HTMLAnchorElement);
      if (index < 0 || !(event.target instanceof Element) || !event.target.matches(":focus-visible")) return;
      focused = index;
      dismissed = false;
      update(true);
    },
    { signal },
  );
  rail.addEventListener(
    "focusout",
    (event) => {
      if (event.relatedTarget instanceof Node && rail.contains(event.relatedTarget)) return;
      focused = null;
      pinned = null;
      update(true);
    },
    { signal },
  );
  rail.addEventListener(
    "keydown",
    (event) => {
      const index = ticks.indexOf(event.target as HTMLAnchorElement);
      if (index < 0) return;
      pressedWith = "";
      let next: number | undefined;
      if (event.key === "ArrowDown") next = Math.min(index + 1, ticks.length - 1);
      else if (event.key === "ArrowUp") next = Math.max(index - 1, 0);
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = ticks.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      ticks[next].focus();
    },
    { signal },
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || event.defaultPrevented || shown === null) return;
      if (rail.contains(event.target as Node)) event.preventDefault();
      dismiss();
    },
    { signal },
  );

  let locked = false;
  let settling = false;
  let settleTimer = 0;
  const settle = () => {
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      settling = false;
    }, SCROLL_SETTLE);
  };
  ticks.forEach((tick, i) => {
    tick.addEventListener("pointerdown", (event) => {
      pressedWith = event.pointerType;
    }, { signal });
    tick.addEventListener("pointercancel", () => {
      pressedWith = null;
    }, { signal });
    tick.addEventListener(
      "click",
      (event) => {
        const pressed = pressedWith;
        pressedWith = null;
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const clickType = "pointerType" in event ? event.pointerType : undefined;
        const type = clickType === "" ? "" : (pressed ?? clickType);
        if (type && type !== "mouse" && pinned !== i) {
          event.preventDefault();
          pinned = i;
          dismissed = false;
          update(false);
          return;
        }
        pinned = null;
        dismissed = true;
        setCurrent(i);
        update(true);
        locked = true;
        settling = true;
        settle();
        if (!scroller) return;
        event.preventDefault();
        const view = scroller.getBoundingClientRect();
        const y = (sections[i].getBoundingClientRect().top - view.top) / (view.height / scroller.offsetHeight || 1);
        const keyed = !type && !viaCard;
        scroller.scrollTo({
          top: scroller.scrollTop + y - scroller.clientTop,
          behavior: reduceMotion.matches || keyed ? "auto" : "smooth",
        });
        sections[i].focus({ preventScroll: true });
      },
      { signal },
    );
  });

  const outside = (target: EventTarget | null) =>
    !(target instanceof Node) || (!rail.contains(target) && !card.contains(target));
  let tapOutside = false;
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType !== "mouse") {
        tapOutside = outside(event.target);
        return;
      }
      if (pinned === null || !outside(event.target)) return;
      pinned = null;
      update(false);
    },
    { capture: true, signal },
  );
  document.addEventListener("pointercancel", () => {
    tapOutside = false;
  }, { capture: true, signal });
  document.addEventListener(
    "pointerup",
    (event) => {
      if (event.pointerType === "mouse") return;
      touchEndedAt = performance.now();
      if (!tapOutside || !outside(event.target)) return;
      tapOutside = false;
      pinned = null;
      hovered = null;
      pointer = null;
      lastX = null;
      overCard = false;
      update(false);
    },
    { capture: true, signal },
  );

  let frame = 0;
  const track = () => {
    frame = 0;
    if (locked) return;
    const view = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    const line = view.top + (view.bottom - view.top) * READ_LINE;
    let next = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) next = i;
    });
    const end = scroller
      ? scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1
      : scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
    if (end) next = sections.length - 1;
    if (next === current) return;
    setCurrent(next);
    render(false);
  };
  const schedule = () => {
    frame ||= requestAnimationFrame(track);
  };
  const onScroll = () => {
    if (settling) return settle();
    locked = false;
    schedule();
  };
  (scroller ?? window).addEventListener("scroll", onScroll, { passive: true, signal });
  window.addEventListener("resize", schedule, { signal });
  reduceMotion.addEventListener(
    "change",
    () => {
      if (reduceMotion.matches) {
        for (const animation of root.getAnimations({ subtree: true })) animation.finish();
      }
    },
    { signal },
  );
  signal.addEventListener("abort", () => {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    clearTimeout(settleTimer);
    cancelAnimationFrame(frame);
    card.removeAttribute("data-showing");
    for (const old of box.querySelectorAll("[data-face]")) old.remove();
    for (const section of tabindexAdded) section.removeAttribute("tabindex");
  });
  setCurrent(current);
  track();
  render(true);
  return () => controller.abort();
}

export function TickRail({
  label,
  items,
  children,
}: {
  label: string;
  items: TickItem[];
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const ids = items.map((item) => item.id).join("|");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return bindTickRail(root);
  }, [ids]);

  return (
    <div ref={rootRef} className="tkr">
      <nav className="tkr-rail" aria-label={label} data-rail>
        {items.map((item, index) => (
          <a
            key={item.id}
            className="tkr-tick"
            href={`#${item.id}`}
            aria-describedby={`${item.id}-note`}
            aria-current={index === 0 ? "location" : undefined}
            data-tick
          >
            <span className="sr-only">{item.title}</span>
            <span className="tkr-line" aria-hidden="true" data-line />
          </a>
        ))}
      </nav>
      <div className="tkr-notes">
        {items.map((item) => (
          <span key={item.id} id={`${item.id}-note`}>
            {item.description}
          </span>
        ))}
      </div>
      <div className="tkr-page" data-scroll>
        {children}
      </div>
      <div className="tkr-card" aria-hidden="true" data-card>
        <div className="tkr-card-box" data-card-box />
      </div>
    </div>
  );
}
