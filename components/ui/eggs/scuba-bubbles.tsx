"use client";

import { useEffect, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggStatus } from "./egg-status";
import styles from "./scuba-bubbles.module.css";

const SHOW_MS = 3600;
const BUBBLES = 18;

/**
 * Easter egg on /now: the 🤿 next to the Divemaster line (and the Divemaster
 * "right now" chip, which passes its own children and label) is a button, and
 * pressing it sends bubbles up the screen. Decorative: the bubbles are hidden
 * from screen readers and from people who prefer reduced motion, who get only
 * the short message.
 */
export function ScubaBubbles({
  children = "🤿",
  label = "Blow bubbles",
  trigger = "now_mask",
  className = "inline-block rounded transition-transform hover:scale-125 active:scale-95 motion-reduce:transition-none",
}: {
  children?: ReactNode;
  label?: string;
  trigger?: string;
  className?: string;
}) {
  const [diving, setDiving] = useState(false);

  useEffect(() => {
    if (!diving) return;
    const timer = window.setTimeout(() => setDiving(false), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [diving]);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        className={className}
        onClick={() => {
          if (diving) return;
          trackEvent("easter_egg", { name: "scuba", trigger });
          setDiving(true);
        }}
      >
        {children}
      </button>
      <EggStatus>{diving && "Blub blub"}</EggStatus>
      {diving && (
        <span className="pointer-events-none fixed inset-0 z-50 block overflow-hidden" data-testid="scuba-bubbles">
          <span aria-hidden="true">
            {Array.from({ length: BUBBLES }, (_, i) => {
              const size = 12 + ((i * 11) % 28);
              return (
                <span
                  key={i}
                  className={styles.bubble}
                  style={{
                    left: `${(i * 41 + 7) % 100}%`,
                    width: size,
                    height: size,
                    animationDelay: `${((i * 5) % 14) / 10}s`,
                    animationDuration: `${1.8 + ((i * 3) % 6) / 4}s`,
                    ["--drift" as string]: `${((i % 5) - 2) * 14}px`,
                  }}
                />
              );
            })}
          </span>
          <span
            aria-hidden="true"
            className={`${styles.message} absolute bottom-24 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-lg`}
          >
            Blub blub 🫧
          </span>
        </span>
      )}
    </>
  );
}
