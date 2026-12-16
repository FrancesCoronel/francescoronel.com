"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatElapsed, openSlideSync, type SlideSync } from "@/lib/slide-sync";
import { SlidePicture, slideFromHash, type ViewerSlide } from "./slide-viewer";

export interface PresenterSlide extends ViewerSlide {
  notes?: string;
}

interface PresenterViewProps {
  slug: string;
  title: string;
  slides: PresenterSlide[];
}

/** Notes text sizes, smallest first; the pick is kept in localStorage. */
export const NOTE_SIZES = ["text-base", "text-lg", "text-xl", "text-2xl", "text-3xl", "text-4xl"] as const;
const NOTE_SIZE_KEY = "presenter-note-size";
const DEFAULT_NOTE_SIZE = 2;

function SlideFrame({ slide, small }: { slide: PresenterSlide; small?: boolean }) {
  return (
    <div className={cn("relative aspect-video w-full overflow-hidden rounded-lg shadow-lg", slide.image ? "bg-white" : "bg-surface-raised")}>
      {slide.image ? (
        <SlidePicture image={slide.image} alt={slide.alt} />
      ) : (
        <div
          className={cn(
            "slide-html prose flex h-full flex-col justify-center overflow-hidden p-[6%] text-ink prose-headings:text-ink dark:prose-invert",
            small ? "prose-sm" : "prose-lg xl:prose-xl",
          )}
        >
          {slide.html}
        </div>
      )}
    </div>
  );
}

/**
 * The speaker's screen at /talks/<slug>/presenter: the current slide, the next
 * one, the speaker notes, a talk timer and the time of day. It moves the deck
 * player on /talks/<slug> in another window (on the projector) and follows it,
 * so either window can drive.
 */
export function PresenterView({ slug, title, slides }: PresenterViewProps) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const sync = useRef<SlideSync | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [banked, setBanked] = useState(0);
  const [noteSize, setNoteSize] = useState(DEFAULT_NOTE_SIZE);

  const startTimer = useCallback(() => setStartedAt((s) => s ?? Date.now()), []);

  const show = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(count - 1, next));
      indexRef.current = clamped;
      setIndex(clamped);
      history.replaceState(null, "", `#slide-${clamped + 1}`);
      return clamped;
    },
    [count],
  );

  const go = useCallback(
    (next: number) => {
      const clamped = show(next);
      sync.current?.go(clamped);
      if (clamped !== 0) startTimer();
    },
    [show, startTimer],
  );

  // Start on the slide in the URL, then follow the deck player
  useEffect(() => {
    const n = slideFromHash(location.hash, count);
    if (n !== null) show(n);
    sync.current = openSlideSync(slug, show, () => indexRef.current);
    return () => {
      sync.current?.close();
      sync.current = null;
    };
  }, [slug, count, show]);

  // The clock and timer tick once a second, starting after hydration
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const saved = Number(localStorage.getItem(NOTE_SIZE_KEY));
    if (Number.isInteger(saved) && saved >= 0 && saved < NOTE_SIZES.length && localStorage.getItem(NOTE_SIZE_KEY) !== null) {
      setNoteSize(saved);
    }
  }, []);

  function changeNoteSize(delta: number) {
    const next = Math.max(0, Math.min(NOTE_SIZES.length - 1, noteSize + delta));
    setNoteSize(next);
    try {
      localStorage.setItem(NOTE_SIZE_KEY, String(next));
    } catch {
      // Private mode: the size just isn't remembered
    }
  }

  const running = startedAt !== null;
  const elapsed = banked + (running && now !== null ? Math.max(0, now - startedAt) : 0);

  function toggleTimer() {
    if (running) {
      setBanked(elapsed);
      setStartedAt(null);
    } else {
      setStartedAt(Date.now());
    }
  }

  function resetTimer() {
    setBanked(0);
    setStartedAt(null);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (e.metaKey || e.ctrlKey || e.altKey || el?.closest("input, textarea, select, [contenteditable='true']")) return;
      // Clickers send PageDown/PageUp. Space always moves on, even with a button focused
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        go(indexRef.current + 1);
      } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) {
        e.preventDefault();
        go(indexRef.current - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        go(0);
      } else if (e.key === "End") {
        e.preventDefault();
        go(count - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, count]);

  const slide = slides[index];
  const next = slides[index + 1];
  const clock = now === null ? "" : new Date(now).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const iconButton =
    "flex h-11 min-w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 px-3 text-sm font-medium text-white transition-colors hover:bg-white/20 disabled:opacity-40";

  return (
    <div className="fixed inset-0 z-[60] flex flex-col gap-4 overflow-auto bg-[#08090a] p-4 text-white lg:p-6">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <h1 className="mr-auto truncate text-base font-semibold text-white/80">
          {title} <span className="font-normal text-white/60">· Presenter view</span>
        </h1>
        <p className="text-lg tabular-nums" aria-live="polite">
          <span className="sr-only">Slide </span>
          {index + 1} / {count}
        </p>
        <div className="flex items-center gap-2">
          <p className="min-w-[4.5ch] text-right text-3xl font-bold tabular-nums" role="timer" aria-label="Time talking">
            {formatElapsed(elapsed)}
          </p>
          <button type="button" onClick={toggleTimer} className={iconButton} aria-label={running ? "Pause timer" : "Start timer"}>
            {running ? "Pause" : "Start"}
          </button>
          <button type="button" onClick={resetTimer} className={iconButton} aria-label="Reset timer">
            Reset
          </button>
        </div>
        <p className="text-lg tabular-nums text-white/70" aria-label="Time of day" suppressHydrationWarning>
          {clock}
        </p>
      </header>

      <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-label="Current slide" className="flex min-w-0 flex-col justify-center">
          <SlideFrame key={slide.number} slide={slide} />
        </section>

        <div className="flex min-h-0 min-w-0 flex-col gap-4">
          <section aria-label="Next slide">
            <p className="mb-2 text-xs font-bold uppercase tracking-widest text-white/60">Next</p>
            {next ? (
              <button
                type="button"
                onClick={() => go(index + 1)}
                className="block w-full max-w-sm rounded-lg text-left opacity-90 transition-opacity hover:opacity-100"
                aria-label={`Go to next slide, ${next.alt}`}
              >
                <SlideFrame key={next.number} slide={next} small />
              </button>
            ) : (
              <div className="flex aspect-video w-full max-w-sm items-center justify-center rounded-lg border border-dashed border-white/20 text-sm text-white/60">
                End of the deck
              </div>
            )}
          </section>

          <section aria-label="Speaker notes" className="flex min-h-[10rem] flex-1 flex-col">
            <div className="mb-2 flex items-center gap-2">
              <p className="mr-auto text-xs font-bold uppercase tracking-widest text-white/60">Notes</p>
              <button
                type="button"
                onClick={() => changeNoteSize(-1)}
                disabled={noteSize === 0}
                className={iconButton}
                aria-label="Smaller notes"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => changeNoteSize(1)}
                disabled={noteSize === NOTE_SIZES.length - 1}
                className={iconButton}
                aria-label="Bigger notes"
              >
                A+
              </button>
            </div>
            <div className="flex-1 overflow-auto rounded-lg bg-white/5 p-4">
              {slide.notes ? (
                <p className={cn("whitespace-pre-line leading-relaxed", NOTE_SIZES[noteSize])}>{slide.notes}</p>
              ) : (
                <p className="text-white/60">No notes for this slide.</p>
              )}
            </div>
          </section>
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className={iconButton} aria-label="Previous slide">
          ←
        </button>
        <button type="button" onClick={() => go(index + 1)} disabled={index === count - 1} className={iconButton} aria-label="Next slide">
          →
        </button>
        <p className="mr-auto text-sm text-white/60">Arrow keys, Space or a clicker move both windows.</p>
        <button
          type="button"
          onClick={() => window.open(`/talks/${slug}#slide-${index + 1}`, `slides-${slug}`)}
          className={iconButton}
          aria-label="Open the slides window"
        >
          Open the slides window
        </button>
      </footer>
    </div>
  );
}
