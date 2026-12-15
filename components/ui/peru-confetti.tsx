"use client";

import { useEffect } from "react";

const SHOW_MS = 3800;
const STILL_MS = 3000;
const PIECES = 36;

/**
 * A few seconds of red and white confetti, the colors of Peru's flag, with a
 * "¡Arriba Perú!" message. Purely decorative. Reduced motion shows only the
 * message.
 */
export function PeruConfetti({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(onDone, still ? STILL_MS : SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" data-testid="peru-confetti">
      <div aria-hidden="true">
        {Array.from({ length: PIECES }, (_, i) => (
          <span
            key={i}
            className={`confetti-piece ${i % 2 ? "confetti-white" : "confetti-red"}`}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${((i * 7) % 12) / 10}s`,
              animationDuration: `${2.2 + ((i * 3) % 7) / 5}s`,
            }}
          />
        ))}
      </div>
      <p
        aria-hidden="true"
        className="confetti-fade absolute bottom-24 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-lg"
      >
        ¡Arriba Perú! 🇵🇪
      </p>
    </div>
  );
}
