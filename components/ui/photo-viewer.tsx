"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";

export interface PhotoViewerImage {
  src: string;
  alt: string;
}

interface ViewerState {
  images: PhotoViewerImage[];
  index: number;
  /** Shown at full size, pannable, instead of fitted to the screen */
  zoomed: boolean;
}

/** How far a finger has to travel, in px, before a swipe counts */
const SWIPE_NEXT = 50;
const SWIPE_CLOSE = 80;
/** Movement under this is still a tap */
const SLOP = 10;

type SwipeAxis = "x" | "y" | null;

interface Swipe {
  pointerId: number;
  startX: number;
  startY: number;
  axis: SwipeAxis;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The full-screen photo viewer a Lightbox opens: arrows, arrow keys and swipes
 * move between photos, and Escape, the ✕, the backdrop or a swipe down close
 * it. Lightbox loads it on the first tap, so post pages don't ship it up front.
 */
export default function PhotoViewer({
  images,
  index,
  onClose,
}: {
  images: PhotoViewerImage[];
  index: number;
  onClose: () => void;
}) {
  const [lb, setLb] = useState<ViewerState>({ images, index, zoomed: false });

  const close = onClose;
  const prev = useCallback(() => setLb((s) => s && { ...s, zoomed: false, index: (s.index - 1 + s.images.length) % s.images.length }), []);
  const next = useCallback(() => setLb((s) => s && { ...s, zoomed: false, index: (s.index + 1) % s.images.length }), []);

  // Touch swipes: left and right move between photos, down closes. Only on the fitted
  // image, since a zoomed photo pans with the same finger.
  const swipe = useRef<Swipe | null>(null);
  const swiped = useRef(false);
  const [drag, setDrag] = useState<{ x: number; y: number; settling: boolean }>({ x: 0, y: 0, settling: false });

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    // Browsers usually send no click after a swipe, so don't let the flag eat the next tap
    swiped.current = false;
    if (e.pointerType === "mouse" || lb.zoomed) return;
    // A second finger means a pinch, not a swipe
    if (swipe.current) {
      swipe.current = null;
      setDrag((d) => ({ x: 0, y: 0, settling: d.x !== 0 || d.y !== 0 }));
      return;
    }
    swipe.current = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, axis: null };
  }, [lb.zoomed]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const s = swipe.current;
    if (!s || s.pointerId !== e.pointerId) return;
    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    if (!s.axis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return;
      s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    // With reduced motion the photo stays still and only changes on release
    if (prefersReducedMotion()) return;
    setDrag(s.axis === "x" ? { x: dx, y: 0, settling: false } : { x: 0, y: Math.max(0, dy), settling: false });
  }, []);

  const endSwipe = useCallback((e: React.PointerEvent, cancelled = false) => {
    const s = swipe.current;
    if (!s || s.pointerId !== e.pointerId) return;
    swipe.current = null;
    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;
    if (s.axis) swiped.current = true; // so the click that follows doesn't zoom or close
    let action: "next" | "previous" | "close" | null = null;
    if (!cancelled && s.axis === "x" && Math.abs(dx) >= SWIPE_NEXT && lb.images.length > 1) {
      action = dx < 0 ? "next" : "previous";
    } else if (!cancelled && s.axis === "y" && dy >= SWIPE_CLOSE) {
      action = "close";
    }
    // Snap back if it didn't go far enough (only if it moved at all, so there's a transition to end)
    setDrag((d) => ({ x: 0, y: 0, settling: !action && (d.x !== 0 || d.y !== 0) }));
    if (!action) return;
    trackEvent("photo_swipe", { action });
    if (action === "close") close();
    else if (action === "next") next();
    else prev();
  }, [lb, close, next, prev]);

  // A swipe ends with a click on whatever was under the finger: swallow it
  const onClickCapture = useCallback((e: React.MouseEvent) => {
    if (!swiped.current) return;
    swiped.current = false;
    e.stopPropagation();
  }, []);
  const toggleZoom = useCallback(() => setLb((s) => s && { ...s, zoomed: !s.zoomed }), []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [lb, close, prev, next]);

  const current = lb.images[lb.index];
  if (!current) return null;

  return (
        <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-sm"
      // Fades out as the photo is pulled down, to show that letting go closes it
      style={drag.y ? { backgroundColor: `rgb(0 0 0 / ${Math.max(0.3, 0.9 - drag.y / 400)})` } : undefined}
      onClick={close}
      onClickCapture={onClickCapture}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endSwipe(e)}
      onPointerCancel={(e) => endSwipe(e, true)}
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      // Clicks on the backdrop close it; swipes report themselves as photo_swipe
      data-track="Close photo viewer"
    >
      {/* Image: fitted to the screen, or full size and pannable once zoomed.
          The scroll area has its own layer so the controls stay put while panning. */}
      <div
        className="absolute inset-0 flex overflow-auto overscroll-contain"
        // Fitted: one-finger moves are swipes (pinch still zooms). Zoomed: the browser pans.
        style={{ touchAction: lb.zoomed ? "auto" : "pinch-zoom" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.src}
          alt={current.alt}
          className={
            lb.zoomed
              ? "m-auto max-w-none shrink-0 cursor-zoom-out rounded-lg shadow-2xl"
              : "m-auto max-h-[90vh] max-w-[90vw] cursor-zoom-in rounded-lg object-contain shadow-2xl"
          }
          style={
            drag.x || drag.y || drag.settling
              ? {
                  transform: `translate3d(${drag.x}px, ${drag.y}px, 0) scale(${1 - Math.min(drag.y, 400) / 2000})`,
                  transition: drag.settling ? "transform 200ms ease-out" : "none",
                }
              : undefined
          }
          onTransitionEnd={() => setDrag((d) => (d.settling ? { ...d, settling: false } : d))}
          draggable={false}
          data-track={lb.zoomed ? "Zoom out photo" : "Zoom in photo"}
          onClick={(e) => { e.stopPropagation(); toggleZoom(); }}
        />
      </div>

      {/* Zoom toggle */}
      <button
        onClick={(e) => { e.stopPropagation(); toggleZoom(); }}
        className="absolute top-4 right-16 flex h-10 items-center justify-center gap-1.5 rounded-full bg-black/60 px-4 text-sm font-medium text-white transition-colors hover:bg-black/80"
        aria-pressed={lb.zoomed}
      >
        {lb.zoomed ? "Fit to screen" : "Full size"}
      </button>

      {/* Close */}
      <button
        onClick={close}
        className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
        aria-label="Close"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 6L6 18M6 6l12 12" />
        </svg>
      </button>

      {/* Prev */}
      {lb.images.length > 1 && (
        <button
          onClick={(e) => { e.stopPropagation(); prev(); }}
          className="absolute left-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 dark:bg-white/10 dark:hover:bg-white/25"
          aria-label="Previous image"
        >
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      )}

      {/* Next */}
      {lb.images.length > 1 && (
        <button
          onClick={(e) => { e.stopPropagation(); next(); }}
          className="absolute right-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 dark:bg-white/10 dark:hover:bg-white/25"
          aria-label="Next image"
        >
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      )}

      {/* Counter */}
      {lb.images.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1.5 text-sm text-white">
          {lb.index + 1} / {lb.images.length}
        </div>
      )}

      {/* Alt caption */}
      {current.alt && !lb.zoomed && (
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 max-w-md text-center text-sm text-white/70 dark:text-white/70">
          {current.alt}
        </div>
      )}
    </div>
  );
}
