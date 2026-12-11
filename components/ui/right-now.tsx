"use client";

import { useEffect, useState } from "react";
import { RIGHT_NOW, pupChip, seasonalChip, timeChip, type NowChip } from "@/lib/right-now";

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

  const seasonal = now ? seasonalChip(now) : null;
  const chips: NowChip[] = [
    ...(seasonal ? [seasonal] : []),
    now ? timeChip(now) : { emoji: "📍", text: "Based in the Bay Area" },
    now ? pupChip(now) : { emoji: "🐕", text: "Corgi mom to Luna and Sueño" },
    ...(compact ? [] : RIGHT_NOW),
  ];

  return (
    <ul aria-label="Right now" className={`flex flex-wrap gap-2 ${className}`}>
      {chips.map((chip) => (
        <li
          key={chip.text}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-line bg-surface-raised px-3 py-1 text-2xs text-ink"
        >
          <span aria-hidden="true">{chip.emoji}</span>
          {chip.text}
        </li>
      ))}
    </ul>
  );
}
