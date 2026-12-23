"use client";

import { useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { trackEvent } from "@/lib/analytics";
import { HOME_TIME_ZONE, SUNRISE_HOUR, SUNSET_HOUR, isDaytime } from "@/lib/right-now";
import { scene, season, skyTone } from "./concord-sky";
import { EggClose } from "./egg-close";
import motion from "./egg-motion.module.css";
import { EggStatus } from "./egg-status";
import styles from "./sky-clock.module.css";
import { useEggDismiss } from "./use-egg-dismiss";

// The drawn scene is the biggest part of the egg: load it on the first tap
const ConcordScene = dynamic(() => import("./concord-scene").then((m) => m.ConcordScene), { ssr: false });

const HIDE_MS = 4500;

/** Hours and minutes past midnight in a time zone, as a fraction of a day's hours (0 to 24). */
function hoursIn(date: Date, timeZone?: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return get("hour") + get("minute") / 60;
}

function monthIn(date: Date, timeZone?: string) {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone, month: "numeric" }).format(date));
}

function clock(date: Date, timeZone?: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(date);
}

const DAY_HOURS = SUNSET_HOUR - SUNRISE_HOUR;

/**
 * Where the sun (while the time chip shows ☀️ or 🌇) or moon (🌙) sits on a
 * half-circle sky, as left/top percentages: rising on the left, highest
 * halfway through the day or night.
 */
export function skyPosition(hours: number) {
  const day = isDaytime(hours);
  const since = (((hours - (day ? SUNRISE_HOUR : SUNSET_HOUR)) % 24) + 24) % 24;
  const progress = since / (day ? DAY_HOURS : 24 - DAY_HOURS);
  const angle = Math.PI * progress;
  return {
    emoji: day ? "☀️" : "🌙",
    tone: skyTone(hours),
    left: (1 - Math.cos(angle)) * 50,
    top: (1 - Math.sin(angle)) * 100,
  };
}

/**
 * Easter egg on the "right now" time chip: pressing it shows a little sky with
 * the sun or moon where it is for Frances right now, and her time next to the
 * visitor's. The sky is decorative; a polite status line has both times. The
 * card slides away by itself, or sooner on Escape, the ✕ or a tap elsewhere.
 */
export function SkyClock({
  children,
  label = "Show the sky",
  trigger = "time_chip",
  className,
  visitorTimeZone,
}: {
  children: ReactNode;
  /** The visitor's time zone; their device's when left out. */
  visitorTimeZone?: string;
  label?: string;
  trigger?: string;
  className?: string;
}) {
  const [shownAt, setShownAt] = useState<Date | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { leaving, close, stay } = useEggDismiss({
    open: shownAt !== null,
    onClose: () => setShownAt(null),
    hideAfterMs: HIDE_MS,
    trigger: button,
  });

  const sky = shownAt && skyPosition(hoursIn(shownAt, HOME_TIME_ZONE));
  const when = shownAt && season(monthIn(shownAt, HOME_TIME_ZONE));
  const view = sky && when && scene(sky.tone, when);
  const mine = shownAt && clock(shownAt, HOME_TIME_ZONE);
  const yours = shownAt && clock(shownAt, visitorTimeZone);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        className={className}
        onClick={() => {
          // Repeat taps while it's up keep the same card and timer, or bring
          // it back if it was on its way out.
          if (shownAt) {
            stay();
            return;
          }
          trackEvent("easter_egg", { name: "sky_clock", trigger });
          setShownAt(new Date());
        }}
      >
        {children}
      </button>
      <EggStatus>
        {view && `${view.caption}. ${mine} for me, ${mine === yours ? "same time for you" : `${yours} for you`}.`}
      </EggStatus>
      {sky && (
        <span
          className={`${styles.card} ${leaving ? motion.sink : ""} fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex w-64 max-w-[calc(100vw-2rem)] flex-col items-center overflow-hidden rounded-2xl border border-line bg-surface-raised pb-4 shadow-lg`}
          data-testid="sky-clock"
          data-egg-popup=""
          onClick={close}
        >
          <EggClose label="Close the sky" close={close} className="top-2 right-2 z-10" />
          {view && (
            <span aria-hidden="true" className={styles.sky} data-tone={sky.tone} data-season={when}>
              <ConcordScene
                view={view}
                tone={sky.tone}
                when={when}
                glow={{ x: 12 + sky.left * 0.76, y: 18 + sky.top * 0.5, sun: sky.emoji === "☀️" }}
              />
              {/* Keep the sun or moon inside the window: map the 0-100% arc onto its middle. */}
              <span className={styles.body} style={{ left: `${12 + sky.left * 0.76}%`, top: `${18 + sky.top * 0.5}%` }}>
                {sky.emoji}
              </span>
            </span>
          )}
          <span aria-hidden="true" className="mt-3 px-5 text-center text-sm font-semibold leading-snug text-ink">
            {view && <span className="mb-1 block text-xs font-normal text-ink-muted">{view.caption}</span>}{" "}
            <span className="block">{mine} for me</span>{" "}
            <span className="block whitespace-nowrap">{mine === yours ? "Same time for you 🤝🏽" : `${yours} for you`}</span>
          </span>
        </span>
      )}
    </>
  );
}
