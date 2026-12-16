"use client";

import { useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggClose } from "./egg-close";
import motion from "./egg-motion.module.css";
import { EggStatus } from "./egg-status";
import styles from "./scuba-bubbles.module.css";
import { useEggDismiss } from "./use-egg-dismiss";

const SHOW_MS = 3600;
const BUBBLES = 18;

/**
 * Easter egg on /now: the 🤿 next to the Divemaster line (and the Divemaster
 * "right now" chip, which passes its own children and label) is a button, and
 * pressing it sends bubbles up the screen. Decorative: the bubbles are hidden
 * from screen readers and from people who prefer reduced motion, who get only
 * the short message. Escape, the ✕ or a tap pops them early.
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
  const button = useRef<HTMLButtonElement>(null);
  const { leaving, close } = useEggDismiss({
    open: diving,
    onClose: () => setDiving(false),
    hideAfterMs: SHOW_MS,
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
          if (diving) return;
          trackEvent("easter_egg", { name: "scuba", trigger });
          setDiving(true);
        }}
      >
        {children}
      </button>
      <EggStatus>{diving && "Blub blub"}</EggStatus>
      {diving && (
        <span
          className={`${leaving ? motion.fade : ""} pointer-events-none fixed inset-0 z-50 block overflow-hidden`}
          data-testid="scuba-bubbles"
        >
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
            data-egg-popup=""
            onClick={close}
            className="pointer-events-auto absolute bottom-24 left-1/2 -translate-x-1/2"
          >
            <span
              aria-hidden="true"
              className={`${motion.pop} block whitespace-nowrap rounded-full border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-lg`}
            >
              Blub blub 🫧
            </span>
            <EggClose label="Pop the bubbles" close={close} />
          </span>
        </span>
      )}
    </>
  );
}
