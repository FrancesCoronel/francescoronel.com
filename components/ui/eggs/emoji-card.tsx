"use client";

import { useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import motion from "./egg-motion.module.css";
import { EggStatus } from "./egg-status";
import { useEggDismiss } from "./use-egg-dismiss";

const HIDE_MS = 6000;

/** "U+1F469 U+1F3FD U+200D U+1F4BB" for an emoji made of several code points. */
export function codePoints(emoji: string) {
  return Array.from(emoji, (ch) => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`).join(" ");
}

/**
 * Easter egg for emoji fans: an emoji that is a button, and pressing it opens
 * a small card with its Unicode name and code points. It pops out of the
 * emoji and closes by itself after a few seconds, or sooner on a second press,
 * Escape, a tap elsewhere or moving focus away.
 */
export function EmojiCard({ emoji, name }: { emoji: string; name: string }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const { leaving, close, stay } = useEggDismiss({
    open,
    onClose: () => setOpen(false),
    hideAfterMs: HIDE_MS,
    trigger: button,
  });

  return (
    <span className="relative inline-block">
      <button
        ref={button}
        type="button"
        aria-label={`${name} emoji details`}
        aria-expanded={open && !leaving}
        className="inline-block rounded transition-transform hover:scale-125 active:scale-95 motion-reduce:transition-none"
        onClick={() => {
          if (open && !leaving) {
            close();
            return;
          }
          if (!open) trackEvent("easter_egg", { name: "emoji_card", trigger: "hero_emoji" });
          stay();
          setOpen(true);
        }}
        onBlur={close}
      >
        {emoji}
      </button>
      <EggStatus>{open && !leaving && `${name}, ${codePoints(emoji)}`}</EggStatus>
      {open && (
        <span
          aria-hidden="true"
          className={`${leaving ? motion.leaving : motion.pop} absolute bottom-full left-1/2 z-40 mb-2 flex origin-bottom w-max max-w-[11rem] -translate-x-1/2 flex-col items-center whitespace-normal rounded-2xl border border-line bg-surface-raised px-3 py-2 text-center shadow-lg`}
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
