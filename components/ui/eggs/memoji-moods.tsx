"use client";

import Image from "next/image";
import { useState } from "react";
import { trackEvent } from "@/lib/analytics";

const MOODS = [
  { file: "memoji-laptop", mood: "Coding 💻" },
  { file: "memoji-lightbulb", mood: "Inspired 💡" },
  { file: "memoji-thinking", mood: "Thinking 🤔" },
  { file: "memoji-fistbump", mood: "Hyped 🤜🏽" },
  { file: "memoji-wink-peace", mood: "Playful 😜" },
  { file: "memoji-thumbs-up", mood: "Approved 👍🏽" },
  { file: "memoji-cute", mood: "Cute 🥰" },
  { file: "memoji-wave", mood: "Waving 👋🏽" },
];

/**
 * Easter egg on /now: the memoji in the page header is a button, and
 * each press swaps it for the next mood. The first one is server rendered and
 * prioritized like the plain image it replaces; the others load only when
 * someone asks for them.
 */
export function MemojiMoods({ className = "" }: { className?: string }) {
  const [index, setIndex] = useState(0);
  const { file, mood } = MOODS[index];

  return (
    <button
      type="button"
      aria-label="Change Frances's mood"
      className="group relative rounded-3xl"
      onClick={() => {
        if (index === 0) trackEvent("easter_egg", { name: "memoji_moods", trigger: "now_memoji" });
        setIndex((index + 1) % MOODS.length);
      }}
    >
      <Image
        src={`/images/assets/${file}.png`}
        alt=""
        width={256}
        height={256}
        className={`${className} transition-transform group-hover:scale-105 group-active:scale-95 motion-reduce:transition-none`}
        priority={index === 0}
        fetchPriority={index === 0 ? "high" : undefined}
      />
      <span
        role="status"
        className={
          index === 0
            ? "sr-only"
            : "absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-surface-raised px-3 py-1 text-2xs font-semibold text-ink shadow"
        }
      >
        {index === 0 ? "" : mood}
      </span>
    </button>
  );
}
