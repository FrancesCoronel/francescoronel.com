"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { canOptimize, cn } from "@/lib/utils";
import { openSlideSync, type SlideSync } from "@/lib/slide-sync";

export interface ViewerSlide {
  number: number;
  /** Picture of an imported slide */
  image?: string;
  /** Alt text for the picture */
  alt: string;
  /** Rendered HTML slide */
  html?: ReactNode;
}

interface SlideViewerProps {
  title: string;
  slides: ViewerSlide[];
  /** The deck's slug: turns on the presenter view, which follows this player from another window */
  slug?: string;
}

/** `#slide-3` in the URL opens (and links to) the third slide. */
export function slideFromHash(hash: string, count: number): number | null {
  const match = /^#slide-(\d+)$/.exec(hash);
  if (!match) return null;
  const n = Number(match[1]);
  return n >= 1 && n <= count ? n - 1 : null;
}

/** Swipes shorter than this (px) count as taps. */
const SWIPE_MIN = 40;

export function SlidePicture({ image, alt, priority }: { image: string; alt: string; priority?: boolean }) {
  return canOptimize(image) ? (
    <Image
      src={image}
      alt={alt}
      fill
      sizes="(min-width: 1248px) 1200px, 100vw"
      className="object-contain"
      priority={priority}
      draggable={false}
    />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={image} alt={alt} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
  );
}

/**
 * The deck player on /talks/<slug>: one 16:9 slide at a time, with buttons,
 * arrow keys, swipes and taps to move, a full screen mode for presenting, and
 * the slide number in the URL so any slide can be linked.
 */
export function SlideViewer({ title, slides, slug }: SlideViewerProps) {
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const sync = useRef<SlideSync | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<number | null>(null);
  const swiped = useRef(false);
  const count = slides.length;

  const show = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(count - 1, next));
      indexRef.current = clamped;
      setIndex(clamped);
      history.replaceState(null, "", clamped === 0 ? location.pathname + location.search : `#slide-${clamped + 1}`);
      return clamped;
    },
    [count],
  );

  const go = useCallback(
    (next: number) => {
      const shown = show(next);
      sync.current?.go(shown);
    },
    [show],
  );

  // Follow the presenter view when it moves, and tell it where we are when it opens
  useEffect(() => {
    if (!slug) return;
    sync.current = openSlideSync(slug, show, () => indexRef.current);
    return () => {
      sync.current?.close();
      sync.current = null;
    };
  }, [slug, show]);

  function openPresenter(deck: string) {
    window.open(`/talks/${deck}/presenter#slide-${indexRef.current + 1}`, `presenter-${deck}`, "popup,width=1280,height=800");
  }

  // Open the slide named in the URL, and follow links to other slides on the page
  useEffect(() => {
    const fromHash = (scroll: boolean) => {
      const n = slideFromHash(location.hash, count);
      if (n === null) return;
      indexRef.current = n;
      setIndex(n);
      if (scroll) sync.current?.go(n);
      if (scroll) rootRef.current!.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    fromHash(false);
    const onHash = () => fromHash(true);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [count]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      if (e.metaKey || e.ctrlKey || e.altKey || el?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (["ArrowRight", "PageDown"].includes(e.key) || (e.key === " " && fullscreen)) {
        e.preventDefault();
        go(index + 1);
      } else if (["ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === "Home" && fullscreen) {
        go(0);
      } else if (e.key === "End" && fullscreen) {
        go(count - 1);
      } else if (e.key.toLowerCase() === "f") {
        void toggleFullscreen();
      } else if (e.key.toLowerCase() === "p" && slug) {
        openPresenter(slug);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await rootRef.current!.requestFullscreen();
    } catch {
      // Full screen isn't allowed here (an iframe, or iPhone Safari); the deck still works inline
    }
  }

  const slide = slides[index];
  const neighbors = [slides[index + 1], slides[index - 1]].filter(Boolean);
  const progress = count > 1 ? (index / (count - 1)) * 100 : 100;

  return (
    <div
      ref={rootRef}
      className={cn(
        // Inline, the slide and its controls fit on one laptop screen
        "relative mx-auto flex w-full max-w-[calc((100svh-14rem)*16/9)] flex-col",
        fullscreen && "h-full max-w-none items-center justify-center bg-black p-0",
      )}
      aria-roledescription="carousel"
      aria-label={`${title} slides`}
    >
      <div
        className={cn(
          "relative w-full overflow-hidden",
          // Slide pictures were designed on white; HTML slides follow the site's light and dark palette
          slide.image ? "bg-white" : "bg-surface-raised",
          fullscreen ? "aspect-video max-h-full max-w-[calc(100vh*16/9)]" : "aspect-video rounded-2xl border border-line shadow-lg",
        )}
        data-track="Next slide (tap)"
        onClick={() => {
          if (swiped.current) {
            swiped.current = false;
            return;
          }
          go(index + 1);
        }}
        onPointerDown={(e) => {
          swipeStart.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipeStart.current === null) return;
          const dx = e.clientX - swipeStart.current;
          swipeStart.current = null;
          if (Math.abs(dx) >= SWIPE_MIN) {
            swiped.current = true;
            go(index + (dx < 0 ? 1 : -1));
          }
        }}
        style={{ touchAction: "pan-y" }}
      >
        <div
          key={slide.number}
          role="group"
          aria-roledescription="slide"
          aria-label={`${slide.number} of ${count}`}
          className="absolute inset-0"
        >
          {slide.image ? (
            <SlidePicture image={slide.image} alt={slide.alt} priority={index === 0} />
          ) : (
            <div className="slide-html prose prose-lg flex h-full flex-col justify-center overflow-hidden p-[6%] text-ink prose-headings:text-ink md:prose-2xl dark:prose-invert">
              {slide.html}
            </div>
          )}
        </div>
        {/* Load the slides on either side so moving is instant */}
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-0">
          {neighbors.map((s) => (s.image ? <SlidePicture key={s.number} image={s.image} alt="" /> : null))}
        </div>
      </div>

      <div
        className={cn(
          "mt-4 flex w-full items-center gap-3",
          fullscreen && "absolute inset-x-0 bottom-0 mt-0 bg-gradient-to-t from-black/70 to-transparent px-6 pb-4 pt-10 text-white opacity-0 transition-opacity hover:opacity-100 focus-within:opacity-100",
        )}
      >
        <button
          type="button"
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="Previous slide"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface-raised text-xl text-ink transition-colors hover:border-navy-400 disabled:opacity-40"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          disabled={index === count - 1}
          aria-label="Next slide"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface-raised text-xl text-ink transition-colors hover:border-navy-400 disabled:opacity-40"
        >
          →
        </button>
        <p className={cn("min-w-[4.5rem] text-sm tabular-nums", fullscreen ? "text-white" : "text-ink-muted")} aria-live="polite">
          <span className="sr-only">Slide </span>
          {index + 1} / {count}
        </p>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-brand-fill transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </div>
        {slug && !fullscreen && (
          <button
            type="button"
            onClick={() => openPresenter(slug)}
            aria-label="Open presenter view"
            className="hidden h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface-raised px-4 text-sm font-medium text-ink transition-colors hover:border-navy-400 md:flex"
          >
            <span aria-hidden>🗒️</span>
            <span>Presenter</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          aria-label={fullscreen ? "Exit full screen" : "Present full screen"}
          className="flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface-raised px-4 text-sm font-medium text-ink transition-colors hover:border-navy-400"
        >
          <span aria-hidden>{fullscreen ? "⤡" : "⤢"}</span>
          <span className="hidden sm:inline">{fullscreen ? "Exit" : "Present"}</span>
        </button>
      </div>
    </div>
  );
}
