"use client";

import { useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggClose } from "./egg-close";
import motion from "./egg-motion.module.css";
import { EggStatus } from "./egg-status";
import styles from "./orange-tree.module.css";
import { useEggDismiss } from "./use-egg-dismiss";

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
 * the fifth is harvest time and the tree shakes. The tree is decorative; a
 * polite status line says how many oranges there are. It slides away a few
 * seconds after the last tap, or sooner on Escape, the ✕ or a tap elsewhere.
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
  const button = useRef<HTMLButtonElement>(null);
  const { leaving, close, stay } = useEggDismiss({
    open,
    onClose: () => {
      setOpen(false);
      setOranges((n) => (n >= FULL ? 0 : n));
    },
    hideAfterMs: HIDE_MS,
    restartKey: oranges,
    trigger: button,
  });

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        className={className}
        onClick={() => {
          if (!open) trackEvent("easter_egg", { name: "orange_tree", trigger });
          stay();
          setOpen(true);
          setOranges((n) => (n >= FULL ? 1 : n + 1));
        }}
      >
        {children}
      </button>
      <EggStatus>{open && (oranges >= FULL ? "Harvest time" : `${oranges} of ${FULL} oranges`)}</EggStatus>
      {open && (
        <span
          className={`${styles.card} ${leaving ? motion.sink : ""} fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex flex-col items-center rounded-2xl border border-line bg-surface-raised px-6 py-4 shadow-lg`}
          data-testid="orange-tree"
          data-egg-popup=""
          onClick={close}
        >
          <span aria-hidden="true" key={oranges >= FULL ? "harvest" : "growing"} className={`${styles.tree} ${oranges >= FULL ? styles.harvest : ""}`}>
            🌳
            {SPOTS.slice(0, oranges).map(([left, top], i) => (
              <span key={i} className={styles.orange} style={{ left: `${left}%`, top: `${top}%` }}>
                🍊
              </span>
            ))}
          </span>
          <span aria-hidden="true" className="mt-2 whitespace-nowrap text-sm font-semibold text-ink">
            {oranges >= FULL ? (
              <span className={motion.pop + " inline-block"}>Harvest time 🧺</span>
            ) : (
              `${oranges} of ${FULL} oranges`
            )}
          </span>
          <EggClose label="Close the orange tree" close={close} />
        </span>
      )}
    </>
  );
}
