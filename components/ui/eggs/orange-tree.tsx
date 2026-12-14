"use client";

import { useEffect, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggStatus } from "./egg-status";
import styles from "./orange-tree.module.css";

const HIDE_MS = 3500;
const FULL = 5;
/** Where each orange sits on the tree's canopy, as left/top percentages. */
const SPOTS = [
  [22, 18], [58, 10], [40, 34], [70, 38], [14, 44],
];

/**
 * Easter egg on /now: the 🍊 next to the orange trees line (and the orange
 * trees "right now" chip, which passes its own children and label) is a button. Each
 * press grows one more orange on a small tree at the bottom of the screen, and
 * the fifth is harvest time. The tree is decorative; a polite status line says
 * how many oranges there are.
 */
export function OrangeTree({
  children = "🍊",
  label = "Grow an orange",
  trigger = "now_orange",
  className = "inline-block rounded transition-transform hover:scale-125 active:scale-95 motion-reduce:transition-none",
}: {
  children?: ReactNode;
  label?: string;
  trigger?: string;
  className?: string;
}) {
  const [oranges, setOranges] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setOpen(false);
      setOranges((n) => (n >= FULL ? 0 : n));
    }, HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [open, oranges]);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        className={className}
        onClick={() => {
          if (!open) trackEvent("easter_egg", { name: "orange_tree", trigger });
          setOpen(true);
          setOranges((n) => (n >= FULL ? 1 : n + 1));
        }}
      >
        {children}
      </button>
      <EggStatus>{open && (oranges >= FULL ? "Harvest time" : `${oranges} of ${FULL} oranges`)}</EggStatus>
      {open && (
        <span
          className={`${styles.card} pointer-events-none fixed bottom-6 left-1/2 z-50 flex flex-col items-center rounded-2xl border border-line bg-surface-raised px-6 py-4 shadow-lg`}
          data-testid="orange-tree"
        >
          <span aria-hidden="true" className={styles.tree}>
            🌳
            {SPOTS.slice(0, oranges).map(([left, top], i) => (
              <span key={i} className={styles.orange} style={{ left: `${left}%`, top: `${top}%` }}>
                🍊
              </span>
            ))}
          </span>
          <span aria-hidden="true" className="mt-2 whitespace-nowrap text-sm font-semibold text-ink">
            {oranges >= FULL ? "Harvest time 🧺" : `${oranges} of ${FULL} oranges`}
          </span>
        </span>
      )}
    </>
  );
}
