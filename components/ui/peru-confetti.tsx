"use client";

import { useState } from "react";
import { EggClose } from "./eggs/egg-close";
import motion from "./eggs/egg-motion.module.css";
import { useEggDismiss } from "./eggs/use-egg-dismiss";

const SHOW_MS = 3800;
const STILL_MS = 3000;
const PIECES = 36;

/**
 * A few seconds of red and white confetti, the colors of Peru's flag, with a
 * "¡Arriba Perú!" message. Purely decorative. Reduced motion shows only the
 * message. It fades out by itself, or sooner on Escape, the ✕ or a tap.
 */
export function PeruConfetti({ onDone }: { onDone: () => void }) {
  const [still] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  const { leaving, close } = useEggDismiss({ open: true, onClose: onDone, hideAfterMs: still ? STILL_MS : SHOW_MS });

  return (
    <div
      className={`${leaving ? motion.fade : ""} pointer-events-none fixed inset-0 z-50 overflow-hidden`}
      data-testid="peru-confetti"
    >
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
      <div data-egg-popup="" onClick={close} className="pointer-events-auto absolute bottom-24 left-1/2 -translate-x-1/2">
        <p
          aria-hidden="true"
          className={`${motion.pop} whitespace-nowrap rounded-full border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-lg`}
        >
          ¡Arriba Perú! 🇵🇪
        </p>
        <EggClose label="Close the confetti" close={close} />
      </div>
    </div>
  );
}
