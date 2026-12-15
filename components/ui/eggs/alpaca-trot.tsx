"use client";

import { useEffect, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggStatus } from "./egg-status";
import styles from "./alpaca-trot.module.css";

const SHOW_MS = 4000;

/**
 * Easter egg on /speaking: the 🎤 in the page heading (and the big microphone
 * picture in the header, which passes its own children) is a button, and
 * pressing it sends an alpaca with a mic trotting across the bottom of the
 * screen (a nod to Peru). Decorative: hidden from screen readers and from
 * people who prefer reduced motion, who get only the short message.
 */
export function AlpacaTrot({
  children = "🎤",
  trigger = "speaking_mic",
  className = "inline-block rounded transition-transform hover:scale-110 active:scale-95 motion-reduce:transition-none",
}: {
  children?: ReactNode;
  trigger?: string;
  className?: string;
}) {
  const [trotting, setTrotting] = useState(false);

  useEffect(() => {
    if (!trotting) return;
    const timer = window.setTimeout(() => setTrotting(false), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [trotting]);

  return (
    <>
      <button
        type="button"
        aria-label="Call the alpaca"
        className={className}
        onClick={() => {
          if (trotting) return;
          trackEvent("easter_egg", { name: "alpaca", trigger });
          setTrotting(true);
        }}
      >
        {children}
      </button>
      <EggStatus>{trotting && "Mic check. Uno, dos"}</EggStatus>
      {trotting && (
        <span
          className="pointer-events-none fixed inset-0 z-50 block overflow-hidden text-base font-normal tracking-normal"
          data-testid="alpaca-trot"
        >
          <span aria-hidden="true" className={styles.runner}>
            <span className={styles.hop}>
              <span className={styles.flip}>🦙</span>
              <span className={styles.mic}>🎤</span>
            </span>
          </span>
          <span
            aria-hidden="true"
            className={`${styles.message} absolute bottom-24 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-lg`}
          >
            Mic check. Uno, dos 🦙
          </span>
        </span>
      )}
    </>
  );
}
