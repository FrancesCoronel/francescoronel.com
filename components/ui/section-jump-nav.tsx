"use client";

import { useEffect, useRef, useState } from "react";

export interface JumpLink {
  id: string;
  label: string;
}

/**
 * A sticky row of links to the sections of a long page. It sits under the
 * site nav and highlights the section being read. On narrow screens the row
 * scrolls sideways, so the highlighted link is slid into view as you read.
 */
export function SectionJumpNav({ links }: { links: JumpLink[] }) {
  const [active, setActive] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const onScroll = () => {
      // The current section is the last one whose top has passed 40% of the viewport
      const line = window.innerHeight * 0.4;
      let current: string | null = null;
      for (const { id } of links) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [links]);

  // Slide the active pill into view inside the row. This scrolls only the row,
  // never the page, and never moves keyboard focus.
  useEffect(() => {
    const list = listRef.current;
    // Nothing to do when every pill already fits (wide screens)
    if (!list || list.scrollWidth <= list.clientWidth) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
    // Back above the first section: return the row to its start
    if (!active) {
      if (list.scrollLeft > 0) list.scrollTo({ left: 0, behavior });
      return;
    }
    // `active` always comes from `links`, so its pill is always rendered
    const pill = Array.from(list.querySelectorAll("a")).find((a) => a.getAttribute("href") === `#${active}`)!;
    const listBox = list.getBoundingClientRect();
    const pillBox = pill.getBoundingClientRect();
    const pad = 24;
    let delta = 0;
    if (pillBox.left < listBox.left + pad) delta = pillBox.left - listBox.left - pad;
    else if (pillBox.right > listBox.right - pad) delta = pillBox.right - listBox.right + pad;
    if (delta === 0) return;
    list.scrollBy({ left: delta, behavior });
  }, [active]);

  return (
    <nav
      aria-label="On this page"
      className="sticky top-[57px] z-40 border-b border-line bg-surface/95 backdrop-blur-lg"
    >
      <ul ref={listRef} className="mx-auto flex max-w-[var(--container-max)] gap-2 overflow-x-auto px-6 py-3 [scrollbar-width:none]">
        {links.map(({ id, label }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              className={`block rounded-full border px-4 py-1.5 text-2xs font-semibold transition-colors ${
                active === id
                  ? "border-brand-fill bg-brand-fill text-on-brand"
                  : "border-line text-ink hover:border-brand hover:text-brand"
              }`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
