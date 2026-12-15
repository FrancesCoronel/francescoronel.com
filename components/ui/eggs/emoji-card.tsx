"use client";

import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggStatus } from "./egg-status";

/** "U+1F469 U+1F3FD U+200D U+1F4BB" for an emoji made of several code points. */
export function codePoints(emoji: string) {
  return Array.from(emoji, (ch) => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`).join(" ");
}

/**
 * Easter egg for emoji fans: an emoji that is a button, and pressing it opens
 * a small card with its Unicode name and code points. Pressing again, Escape
 * or moving focus away closes it.
 */
export function EmojiCard({ emoji, name }: { emoji: string; name: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <span className="relative inline-block">
      <button
        type="button"
        aria-label={`${name} emoji details`}
        aria-expanded={open}
        className="inline-block rounded transition-transform hover:scale-125 active:scale-95 motion-reduce:transition-none"
        onClick={() => {
          if (!open) trackEvent("easter_egg", { name: "emoji_card", trigger: "hero_emoji" });
          setOpen(!open);
        }}
        onBlur={() => setOpen(false)}
      >
        {emoji}
      </button>
      <EggStatus>{open && `${name}, ${codePoints(emoji)}`}</EggStatus>
      {open && (
        <span
          aria-hidden="true"
          className="absolute bottom-full left-1/2 z-40 mb-2 flex w-max max-w-[11rem] -translate-x-1/2 flex-col items-center whitespace-normal rounded-2xl border border-line bg-surface-raised px-3 py-2 text-center shadow-lg"
        >
          <span className="text-3xl leading-none">
            {emoji}
          </span>
          <span className="mt-1 text-2xs font-semibold leading-snug text-ink">{name}</span>
          <span className="font-mono text-2xs text-ink-muted">{codePoints(emoji)}</span>
        </span>
      )}
    </span>
  );
}
