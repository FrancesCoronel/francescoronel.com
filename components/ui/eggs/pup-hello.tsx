"use client";

import { useEffect, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import styles from "./pup-hello.module.css";

const HIDE_MS = 4000;

/**
 * Easter egg on the "right now" pups chip: pressing it has Luna and Sueño
 * trot in from either side and meet with a heart. Pressing again while they're
 * showing boops them, and the status line counts the boops. The pups are
 * decorative; a polite status line says hi.
 */
export function PupHello({
  children,
  label = "Say hi to Luna and Sueño",
  trigger = "pups_chip",
  className,
}: {
  children: ReactNode;
  label?: string;
  trigger?: string;
  className?: string;
}) {
  const [boops, setBoops] = useState(0);
  const open = boops > 0;

  // Boops don't restart the timer, so the card always leaves after HIDE_MS.
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setBoops(0), HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        className={className}
        onClick={() => {
          if (!open) trackEvent("easter_egg", { name: "pup_hello", trigger });
          setBoops((n) => n + 1);
        }}
      >
        {children}
      </button>
      {open && (
        <span
          className={`${styles.card} pointer-events-none fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex w-max max-w-[calc(100vw-2rem)] flex-col items-center rounded-2xl border border-line bg-surface-raised px-6 py-4 shadow-lg`}
          data-testid="pup-hello"
        >
          <span aria-hidden="true" className="flex items-end gap-2">
            <span className={`${styles.luna} flex flex-col items-center`}>
              <span className={styles.pup}>🐕</span>
              <span className="text-xs font-semibold text-ink-muted">Luna</span>
            </span>
            <span className={`${styles.heart} mb-8`}>❤️</span>
            <span className={`${styles.sueno} flex flex-col items-center`}>
              <span className={styles.pup}>🐕</span>
              <span className="text-xs font-semibold text-ink-muted">Sueño</span>
            </span>
          </span>
          <span role="status" className="mt-2 text-center text-sm font-semibold text-ink">
            {boops === 1 ? (
              "Luna and Sueño say hi 🐾"
            ) : (
              <span key={boops} className={styles.boop}>
                {boops - 1} {boops === 2 ? "boop" : "boops"} 🐾
              </span>
            )}
          </span>
        </span>
      )}
    </>
  );
}
