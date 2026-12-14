"use client";

import { useEffect, useState, type ReactNode } from "react";
import { RIGHT_NOW, pupChip, timeChip, type NowChip } from "@/lib/right-now";
import { OrangeTree } from "@/components/ui/eggs/orange-tree";
import { PupHello } from "@/components/ui/eggs/pup-hello";
import { ScubaBubbles } from "@/components/ui/eggs/scuba-bubbles";
import { SkyClock } from "@/components/ui/eggs/sky-clock";

const CHIP = "inline-flex items-center gap-1.5 rounded-2xl border border-line bg-surface-raised px-3 py-1 text-2xs text-ink";
const EGG_CHIP = `${CHIP} transition-transform hover:-translate-y-0.5 hover:border-horchata-700 dark:hover:border-accent-light active:scale-95 motion-reduce:transition-none`;

const skyChip = (content: ReactNode, text: string) => (
  <SkyClock label={`${text}. Show the sky`} className={EGG_CHIP}>
    {content}
  </SkyClock>
);

/** Chips that are also Easter eggs, keyed by their emoji. */
const EGG_CHIPS: Record<string, (content: ReactNode, text: string) => ReactNode> = {
  "🐕": (content, text) => (
    <PupHello label={`${text}. Say hi`} className={EGG_CHIP}>
      {content}
    </PupHello>
  ),
  "☀️": skyChip,
  "🌇": skyChip,
  "🌙": skyChip,
  "🍊": (content, text) => (
    <OrangeTree label={`${text}. Grow an orange`} trigger="now_chip" className={EGG_CHIP}>
      {content}
    </OrangeTree>
  ),
  "🤿": (content, text) => (
    <ScubaBubbles label={`${text}. Blow bubbles`} trigger="now_chip" className={EGG_CHIP}>
      {content}
    </ScubaBubbles>
  ),
};

/**
 * Small "right now" chips: Frances's local time, what the pups are doing and
 * whatever is in RIGHT_NOW. The clock-based chips fill in after hydration (the
 * server can't know the visitor's "now") and refresh every minute. `compact`
 * keeps only the clock-based chips, for the homepage hero.
 */
export function RightNow({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const chips: NowChip[] = [
    now ? timeChip(now) : { emoji: "📍", text: "Based in the Bay Area" },
    now ? pupChip(now) : { emoji: "🐕", text: "Corgi mom to Luna and Sueño" },
    ...(compact ? [] : RIGHT_NOW),
  ];

  return (
    <ul aria-label="Right now" className={`flex flex-wrap gap-2 ${className}`}>
      {chips.map((chip, i) => {
        // The clock chips change text every minute; a stable key keeps an open egg mounted.
        const key = i < 2 ? `clock-${i}` : chip.text;
        const content = (
          <>
            <span aria-hidden="true">{chip.emoji}</span>
            {chip.text}
          </>
        );
        const egg = EGG_CHIPS[chip.emoji];
        return egg ? (
          <li key={key} className="inline-flex">
            {egg(content, chip.text)}
          </li>
        ) : (
          <li key={key} className={CHIP}>
            {content}
          </li>
        );
      })}
    </ul>
  );
}
