"use client";

import { useEffect, useState } from "react";
import type { Heading } from "@/lib/extract-headings";

interface TableOfContentsProps {
  headings: Heading[];
  /** `sm` for the desktop rail; `lg` for the phone sheet, with 20px text and bigger tap targets. */
  size?: "sm" | "lg";
  /** Called before scrolling to a section, e.g. to close the phone sheet first. */
  onNavigate?: (id: string) => void;
}

/** Share of the viewport, from the top, a heading must pass to count as the current section. */
const ACTIVE_LINE = 0.35;

/** Drops trailing emoji so a label never wraps onto a line of its own. */
export function tocLabel(text: string) {
  return text.replace(/[\s\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}️‍]+$/u, "") || text;
}

/**
 * The current section is the last heading that has scrolled above ACTIVE_LINE.
 * Before the first heading nothing is active.
 */
export function useActiveHeading(headings: Heading[]) {
  const [activeId, setActiveId] = useState("");

  useEffect(() => {
    const headingEls = headings
      .map(({ id }) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (headingEls.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * ACTIVE_LINE;
      let current = "";
      for (const el of headingEls) {
        if (el.getBoundingClientRect().top > line) break;
        current = el.id;
      }
      setActiveId(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [headings]);

  return [activeId, setActiveId] as const;
}

/**
 * "On this page" progress rail: sections you've passed fill in with the accent,
 * the line fills down to the current section, and a counter shows how far along you are.
 */
export function TableOfContents({ headings, size = "sm", onNavigate }: TableOfContentsProps) {
  const [activeId, setActiveId] = useActiveHeading(headings);

  if (headings.length === 0) return null;

  const activeIndex = headings.findIndex((h) => h.id === activeId);
  const lg = size === "lg";

  return (
    <nav aria-label="Table of contents">
      {/* The phone sheet shows its own title and counter */}
      {!lg && (
        <div className="mb-4 flex items-baseline justify-between gap-3 text-2xs font-semibold uppercase tracking-widest text-ink-muted">
          <p>On this page</p>
          {activeIndex >= 0 && (
            <p className="font-normal normal-case tracking-normal tabular-nums">
              <span className="sr-only">Section </span>
              {activeIndex + 1} of {headings.length}
            </p>
          )}
        </div>
      )}
      <ol>
        {headings.map(({ id, text, level }, i) => {
          const isActive = i === activeIndex;
          const isRead = i < activeIndex;
          const isLast = i === headings.length - 1;
          const isTop = level === 2;
          return (
            <li
              key={id}
              className={lg ? "relative" : "relative pb-3 pl-7"}
              style={lg ? { paddingLeft: "2rem" } : undefined}
            >
              {!isLast && (
                <span
                  aria-hidden="true"
                  data-testid="toc-line"
                  style={lg ? { top: "1.65rem", bottom: "-1.15rem" } : undefined}
                  className={[
                    "absolute bottom-[-0.45rem] left-[5px] top-[0.95rem] w-px transition-colors",
                    isRead ? "bg-brand" : "bg-line",
                  ].join(" ")}
                />
              )}
              <span
                aria-hidden="true"
                data-testid="toc-dot"
                style={lg ? { top: "1.15rem" } : undefined}
                className={[
                  "absolute top-[0.45rem] rounded-full transition-colors",
                  isTop ? "left-0 size-[11px] border-2" : "left-[2px] size-[7px] border",
                  isActive
                    ? "border-brand bg-brand ring-4 ring-brand/15"
                    : isRead
                      ? "border-brand bg-brand"
                      : "border-ink-muted/40 bg-surface",
                ].join(" ")}
              />
              <a
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate?.(id);
                  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
                  setActiveId(id);
                }}
                aria-current={isActive ? "location" : undefined}
                className={[
                  lg ? "block py-2.5 text-sm transition-colors" : "block text-2xs leading-snug transition-colors",
                  isActive ? "font-semibold text-ink" : "text-ink-muted hover:text-ink",
                ].join(" ")}
              >
                {tocLabel(text)}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
