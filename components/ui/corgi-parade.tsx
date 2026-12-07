"use client";

import { useEffect } from "react";
import { Corgi } from "@/components/ui/corgi";

const WALK_MS = 7000;
const STILL_MS = 4000;

/**
 * Luna and Sueño trot across the bottom of the screen, then leave. With
 * reduced motion they just sit there for a few seconds instead. Purely
 * decorative: the message is announced once through a polite live region.
 */
export function CorgiParade({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(onDone, still ? STILL_MS : WALK_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [onDone]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 h-40 overflow-hidden" data-testid="corgi-parade">
      <p
        role="status"
        className="corgi-fade absolute bottom-28 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-lg"
      >
        Luna and Sueño say hi 🐾
      </p>
      <div className="corgi-walk absolute bottom-3 left-0 flex items-end gap-3">
        <figure className="flex flex-col items-center">
          <Corgi walking className="corgi-bob h-14 w-auto" />
          <figcaption className="rounded-full bg-surface-raised px-2 text-xs font-semibold text-ink">Sueño</figcaption>
        </figure>
        <figure className="flex flex-col items-center">
          <Corgi walking className="corgi-bob h-16 w-auto [animation-delay:-0.12s]" />
          <figcaption className="rounded-full bg-surface-raised px-2 text-xs font-semibold text-ink">Luna</figcaption>
        </figure>
      </div>
    </div>
  );
}
