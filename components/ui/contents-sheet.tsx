"use client";

import { useEffect, useRef, useState } from "react";
import type { Heading } from "@/lib/extract-headings";
import { TableOfContents, tocLabel, useActiveHeading } from "./table-of-contents";

interface ContentsSheetProps {
  headings: Heading[];
  /** Show the button right away instead of after the reader scrolls. For Storybook. */
  initiallyVisible?: boolean;
}

/** Keeps the page behind the open sheet from scrolling. */
function lockPageScroll(locked: boolean) {
  document.documentElement.style.overflow = locked ? "hidden" : "";
}

/** The dialog fills the screen as a dimmed backdrop; taps on it close the sheet. */
const DIALOG_STYLE = {
  position: "fixed",
  inset: 0,
  width: "100%",
  height: "100%",
  maxWidth: "none",
  maxHeight: "none",
  margin: 0,
  border: "none",
} as const;

/** The sheet itself, pinned to the bottom. */
const SHEET_STYLE = {
  position: "absolute",
  inset: "auto 0 0 0",
  margin: "0 auto",
  maxWidth: "36rem",
  maxHeight: "75dvh",
  borderRadius: "1rem 1rem 0 0",
} as const;

/** Where the desktop rail takes over (Tailwind's xl). */
const RAIL_QUERY = "(min-width: 1280px)";

/** How far down the page, in px, before the Contents button shows. */
const SHOW_AFTER = 400;

/**
 * Phone and tablet table of contents (below xl, where the rail is hidden).
 * A floating "Contents" pill names the current section; tapping it opens a
 * bottom sheet with the same progress list as the desktop rail. The sheet is
 * a native modal <dialog>, so focus stays inside, Escape closes it and the
 * page behind is inert. Tapping a section closes the sheet and scrolls there.
 */
export function ContentsSheet({ headings, initiallyVisible = false }: ContentsSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(initiallyVisible);
  const [open, setOpen] = useState(false);
  const [activeId] = useActiveHeading(headings);
  const [hasRail, setHasRail] = useState(false);

  // Inline styles and a media query instead of new utility classes keep the
  // shared CSS file every page loads within its budget (e2e/page-weight.spec.ts)
  useEffect(() => {
    const query = window.matchMedia(RAIL_QUERY);
    const update = () => {
      // Widening to the rail unmounts the sheet, so close it first or the
      // page would stay scroll-locked
      if (query.matches && dialogRef.current?.open) {
        lockPageScroll(false);
        dialogRef.current.close();
        setOpen(false);
      }
      setHasRail(query.matches);
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (initiallyVisible) return;
    const onScroll = () => {
      // Hide once the post body has scrolled away (related posts, newsletter)
      const end = document.querySelector("[data-post-end]");
      const pastEnd = end ? end.getBoundingClientRect().top < window.innerHeight * 0.5 : false;
      setVisible(window.scrollY > SHOW_AFTER && !pastEnd);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [initiallyVisible]);

  // Unlock page scroll if the post unmounts with the sheet open
  useEffect(() => () => lockPageScroll(false), []);

  if (headings.length === 0 || hasRail) return null;

  const activeIndex = headings.findIndex((h) => h.id === activeId);
  const current = activeIndex >= 0 ? headings[activeIndex] : null;

  const show = () => {
    dialogRef.current?.showModal();
    lockPageScroll(true);
    setOpen(true);
  };
  // Unlock right away (not on the async close event) so a section tap can scroll the page
  const close = () => {
    lockPageScroll(false);
    dialogRef.current?.close();
  };

  return (
    <div>
      {visible && (
        <button
          ref={buttonRef}
          type="button"
          onClick={show}
          aria-haspopup="dialog"
          aria-label={current ? `Contents, now reading: ${tocLabel(current.text)}` : "Contents"}
          data-track="Open contents sheet"
          // Stays mounted (hidden) while the sheet is open so focus can return to it
          style={{ maxWidth: "calc(100vw - 6.5rem)", visibility: open ? "hidden" : undefined }}
          className="fixed bottom-16 left-4 z-50 flex h-11 items-center gap-2 rounded-full border border-line bg-surface-raised pl-3 pr-4 text-xs font-semibold text-ink shadow-lg transition-colors hover:border-brand sm:bottom-20"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-brand"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M9 6h11M9 12h11M9 18h11" />
            <circle cx="4" cy="6" r="1" fill="currentColor" />
            <circle cx="4" cy="12" r="1" fill="currentColor" />
            <circle cx="4" cy="18" r="1" fill="currentColor" />
          </svg>
          <span className="truncate">{current ? tocLabel(current.text) : "Contents"}</span>
          {current && (
            <span className="shrink-0 font-normal tabular-nums text-ink-muted">
              {activeIndex + 1}/{headings.length}
            </span>
          )}
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="contents-sheet-title"
        data-track="Contents sheet"
        onClose={() => {
          lockPageScroll(false);
          setOpen(false);
          // Give focus back to the Contents button once it shows again
          requestAnimationFrame(() => buttonRef.current?.focus({ preventScroll: true }));
        }}
        onClick={(e) => {
          // A tap on the backdrop lands on the <dialog> itself
          if (e.target === e.currentTarget) close();
        }}
        style={DIALOG_STYLE}
        className="bg-black/50 p-0 text-ink"
      >
        <div
          style={SHEET_STYLE}
          className="flex flex-col overflow-hidden border-t border-line bg-surface-raised shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 pb-3" style={{ paddingTop: "0.5rem" }}>
            <div>
              <span aria-hidden="true" className="mx-auto mb-2 block h-1 w-10 rounded-full bg-line" />
              <h2 id="contents-sheet-title" className="text-sm font-bold">
                On this page
                {current && (
                  <span className="ml-2 font-normal tabular-nums text-ink-muted">
                    <span className="sr-only">, section </span>
                    {activeIndex + 1} of {headings.length}
                  </span>
                )}
              </h2>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close contents"
              data-track="Close contents sheet"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink"
            >
              <svg
                aria-hidden="true"
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div
            className="overflow-y-auto overscroll-contain px-5"
            style={{ paddingTop: "0.5rem", paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
          >
            <TableOfContents headings={headings} size="lg" onNavigate={close} />
          </div>
        </div>
      </dialog>
    </div>
  );
}
