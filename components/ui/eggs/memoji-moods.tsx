"use client";

import Image from "next/image";
import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import styles from "./memoji-moods.module.css";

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
 * each press wiggles in the next mood, with a label that pops up and fades
 * after a few seconds. The first one is server rendered and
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
        key={file}
        src={`/images/assets/${file}.png`}
        alt=""
        width={256}
        height={256}
        className={`${className} ${index === 0 ? "" : styles.swap} transition-transform group-hover:scale-105 group-active:scale-95 motion-reduce:transition-none`}
        priority={index === 0}
        fetchPriority={index === 0 ? "high" : undefined}
      />
      <span role="status" className={index === 0 ? "sr-only" : "absolute -bottom-3 left-1/2 -translate-x-1/2"}>
        {index !== 0 && (
          <span
            key={index}
            className={`${styles.label} block whitespace-nowrap rounded-full border border-line bg-surface-raised px-3 py-1 text-2xs font-semibold text-ink shadow`}
          >
            {mood}
          </span>
        )}
      </span>
    </button>
  );
}
