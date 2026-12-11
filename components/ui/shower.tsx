"use client";

import { useEffect } from "react";

const SHOW_MS = 3800;
const STILL_MS = 3000;
const PIECES = 36;

const KINDS = {
  /** Red and white, the colors of Peru's flag. */
  peru: { message: "¡Arriba Perú! 🇵🇪", emoji: null },
  /** The emoji this site leans on most. */
  emoji: {
    message: "Emoji are my love language 💛",
    emoji: ["👋🏽", "🐾", "🇵🇪", "🚀", "👩🏽‍💻", "✨", "🍊", "🤿", "💛", "🎤", "🌉", "🫶🏽"],
  },
};

export type ShowerKind = keyof typeof KINDS;

/**
 * A few seconds of confetti (Peru's red and white) or falling emoji, with a
 * short message. Purely decorative. Reduced motion shows only the message.
 */
export function Shower({ kind, onDone }: { kind: ShowerKind; onDone: () => void }) {
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(onDone, still ? STILL_MS : SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  const { message, emoji } = KINDS[kind];

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" data-testid={`${kind}-shower`}>
      <div aria-hidden="true">
        {Array.from({ length: PIECES }, (_, i) => (
          <span
            key={i}
            className={emoji ? "shower-piece shower-emoji" : `shower-piece ${i % 2 ? "shower-white" : "shower-red"}`}
            style={{
              left: `${(i * 37) % 100}%`,
              animationDelay: `${((i * 7) % 12) / 10}s`,
              animationDuration: `${2.2 + ((i * 3) % 7) / 5}s`,
            }}
          >
            {emoji?.[i % emoji.length]}
          </span>
        ))}
      </div>
      <p
        role="status"
        className="shower-fade absolute bottom-24 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-lg"
      >
        {message}
      </p>
    </div>
  );
}
