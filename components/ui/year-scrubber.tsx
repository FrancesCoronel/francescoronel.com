"use client";

import { useEffect, useRef } from "react";

export interface YearCount {
  year: string;
  count: number;
}

interface YearScrubberProps {
  years: YearCount[];
  /** The year of the first post on the page being shown */
  activeYear: string | null;
  onJump: (year: string) => void;
}

/** Year of a post's `YYYY-MM-DD` date, read from the string so time zones can't shift it */
export function postYear(date: string): string {
  return date.slice(0, 4);
}

/** Years in the order the posts are listed, with how many posts each has */
export function countYears(posts: { date: string }[]): YearCount[] {
  const counts = new Map<string, number>();
  for (const p of posts) {
    const y = postYear(p.date);
    counts.set(y, (counts.get(y) ?? 0) + 1);
  }
  return [...counts].map(([year, count]) => ({ year, count }));
}

/**
 * A row of year chips that sticks under the site nav while the post grid
 * scrolls, so a phone reader can jump straight to 2016 instead of paging
 * through 18 posts at a time. On phones it scrolls sideways; on wide screens
 * it wraps and stays in place, since two sticky rows would cover the cards.
 */
export function YearScrubber({ years, activeYear, onJump }: YearScrubberProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  // Keep the active chip in view without moving the page itself
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!row || !chip) return;
    const left = chip.offsetLeft - row.offsetLeft;
    if (left < row.scrollLeft || left + chip.offsetWidth > row.scrollLeft + row.clientWidth) {
      row.scrollLeft = left - (row.clientWidth - chip.offsetWidth) / 2;
    }
  }, [activeYear]);

  if (years.length < 2) return null;

  return (
    <nav
      aria-label="Jump to year"
      className="sticky top-14 z-10 -mx-6 mt-4 border-b border-line bg-surface-muted/95 px-6 py-3 backdrop-blur-lg lg:static lg:border-b-0"
    >
      <div ref={rowRef} className="relative flex gap-2 overflow-x-auto lg:flex-wrap">
        {years.map(({ year, count }) => {
          const active = year === activeYear;
          return (
            <button
              key={year}
              type="button"
              onClick={() => onJump(year)}
              aria-current={active ? "true" : undefined}
              data-track={`Jump to ${year}`}
              className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? "bg-brand-fill text-on-brand"
                  : "bg-surface-raised text-ink hover:text-brand"
              }`}
            >
              {year}
              <span className={`ml-1.5 ${active ? "" : "text-ink-muted"}`} aria-hidden="true">
                {count}
              </span>
              {/* The name screen readers hear matches the visible text, with the count spelled out */}
              <span className="sr-only">{`, ${count} ${count === 1 ? "post" : "posts"}`}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
