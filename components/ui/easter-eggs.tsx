"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { EGG_EVENT, type Egg, type EggDetail } from "@/lib/eggs";

const CorgiHello = dynamic(
  () => import("@/components/ui/corgi-hello").then((m) => m.CorgiHello),
  { ssr: false },
);
const Shower = dynamic(
  () => import("@/components/ui/shower").then((m) => m.Shower),
  { ssr: false },
);

const KONAMI = [
  "arrowup", "arrowup", "arrowdown", "arrowdown",
  "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a",
];
const WORDS: [string, Egg][] = [
  ["luna", "corgis"],
  ["sueno", "corgis"],
  ["sueño", "corgis"],
  ["peru", "peru"],
  ["perú", "peru"],
  ["emoji", "emoji"],
];

const GREETING = [
  "%cHola, curious human (or agent) 👋🏽",
  "%cThis site is open source: https://github.com/FrancesCoronel/francescoronel.com",
  "Agents, start at https://www.francescoronel.com/llms.txt",
  "Humans, try typing luna, peru or emoji on any page. 🐾",
].join("\n");

let greeted = false;

function isTyping(target: EventTarget | null) {
  return (
    target instanceof Element &&
    target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") !== null
  );
}

const NONE: Record<Egg, boolean> = { corgis: false, peru: false, emoji: false };

/**
 * Site-wide Easter eggs. Renders nothing until one is found, and each egg's
 * code only loads then. Keyboard triggers: the Konami code or typing "luna" /
 * "sueño" (corgis), typing "peru" (red and white confetti) or "emoji" (an
 * emoji shower).
 * Buttons anywhere on the site start one with triggerEgg(), so every egg can
 * be reached on a phone.
 */
export function EasterEggs() {
  const [open, setOpen] = useState(NONE);

  const start = useCallback((egg: Egg, trigger: string) => {
    setOpen((current) => {
      if (current[egg]) return current;
      trackEvent("easter_egg", { name: egg, trigger });
      return { ...current, [egg]: true };
    });
  }, []);
  const stop = useCallback((egg: Egg) => setOpen((current) => ({ ...current, [egg]: false })), []);
  const stopCorgis = useCallback(() => stop("corgis"), [stop]);
  const stopEmoji = useCallback(() => stop("emoji"), [stop]);
  const stopPeru = useCallback(() => stop("peru"), [stop]);

  useEffect(() => {
    if (greeted) return;
    greeted = true;
    console.log(
      GREETING,
      "font-size:16px;font-weight:700;color:#c2362e",
      "font-size:12px",
    );
  }, []);

  useEffect(() => {
    let keys: string[] = [];
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      const key = e.key.toLowerCase();
      keys = [...keys, key].slice(-KONAMI.length);
      if (keys.join() === KONAMI.join()) {
        keys = [];
        start("corgis", "konami");
        return;
      }
      if (key.length === 1) {
        typed = (typed + key).slice(-5);
        const match = WORDS.find(([word]) => typed.endsWith(word));
        if (match) {
          typed = "";
          start(match[1], "typed_name");
        }
      }
    };
    const onEgg = (e: Event) => {
      const { egg, trigger } = (e as CustomEvent<EggDetail>).detail;
      start(egg, trigger);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(EGG_EVENT, onEgg);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(EGG_EVENT, onEgg);
    };
  }, [start]);

  return (
    <>
      {open.corgis && <CorgiHello onDone={stopCorgis} />}
      {open.peru && <Shower kind="peru" onDone={stopPeru} />}
      {open.emoji && <Shower kind="emoji" onDone={stopEmoji} />}
    </>
  );
}
