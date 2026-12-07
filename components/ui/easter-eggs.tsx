"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";

const CorgiParade = dynamic(
  () => import("@/components/ui/corgi-parade").then((m) => m.CorgiParade),
  { ssr: false },
);

/** Window event the footer's paw button sends to start the parade. */
export const CORGI_EVENT = "corgi-parade";

const KONAMI = [
  "arrowup", "arrowup", "arrowdown", "arrowdown",
  "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a",
];
const WORDS = ["luna", "sueno", "sueño"];

const GREETING = [
  "%cHola, curious human (or agent) 👋🏽",
  "%cThis site is open source: https://github.com/FrancesCoronel/francescoronel.com",
  "Agents, start at https://www.francescoronel.com/llms.txt",
  "Humans, try the Konami code, or type Luna. 🐾",
].join("\n");

let greeted = false;

function isTyping(target: EventTarget | null) {
  return (
    target instanceof Element &&
    target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") !== null
  );
}

/**
 * Site-wide Easter eggs. Renders nothing until one is found, and the parade's
 * code only loads then. Triggers: the Konami code, typing "luna" or "sueño"
 * anywhere outside a form field, or the paw button in the footer.
 */
export function EasterEggs() {
  const [parade, setParade] = useState(false);

  const start = useCallback((trigger: string) => {
    setParade((running) => {
      if (!running) trackEvent("easter_egg", { name: "corgi_parade", trigger });
      return true;
    });
  }, []);
  const stop = useCallback(() => setParade(false), []);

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
        start("konami");
        return;
      }
      if (key.length === 1) {
        typed = (typed + key).slice(-5);
        if (WORDS.some((w) => typed.endsWith(w))) {
          typed = "";
          start("typed_name");
        }
      }
    };
    const onPaw = () => start("paw_button");
    window.addEventListener("keydown", onKey);
    window.addEventListener(CORGI_EVENT, onPaw);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(CORGI_EVENT, onPaw);
    };
  }, [start]);

  return parade ? <CorgiParade onDone={stop} /> : null;
}
