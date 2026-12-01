"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/**
 * Hides its children behind a "Show N more" button. The hidden content stays
 * in the HTML, so search and crawlers still see it.
 */
export function ShowMore({
  count,
  noun,
  one,
  earlier = true,
  children,
}: {
  count: number;
  noun: string;
  /** Singular noun, used when only one item is hidden */
  one?: string;
  /** Say "Show 5 earlier roles" (default) or "Show 5 more awards" */
  earlier?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const label = count === 1 && one ? one : noun;
  if (count === 0) return null;

  return (
    <>
      <div id={id} hidden={!open}>
        {children}
      </div>
      <div className="mt-8 flex justify-center">
        <Button variant="secondary" size="sm" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          {open ? `Show fewer ${label}` : `Show ${count} ${earlier ? "earlier" : "more"} ${label}`}
          <svg
            className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </Button>
      </div>
    </>
  );
}
