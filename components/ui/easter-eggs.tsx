"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { EGG_EVENT, type EggDetail } from "@/lib/eggs";
import { EggStatus } from "./eggs/egg-status";

const PeruConfetti = dynamic(
  () => import("@/components/ui/peru-confetti").then((m) => m.PeruConfetti),
  { ssr: false },
);

const KONAMI = [
  "arrowup", "arrowup", "arrowdown", "arrowdown",
  "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a",
];
const WORDS = ["peru", "perú"];

const GREETING = [
  "%cHola, curious human (or agent) 👋🏽",
  "%cThis site is open source: https://github.com/FrancesCoronel/francescoronel.com",
  "Agents, start at https://www.francescoronel.com/llms.txt",
  "Humans, click anywhere on the page and type p-e-r-u, or tap the 🇵🇪 on the homepage.",
].join("\n");

let greeted = false;

function isTyping(target: EventTarget | null) {
  return (
    target instanceof Element &&
    target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") !== null
  );
}

/**
 * Site-wide Easter eggs. Renders nothing until one is found, and the egg's
 * code only loads then. The Konami code or typing "peru" outside a form field
 * drops red and white confetti. Buttons anywhere on the site start it with
 * triggerEgg(), so it can be reached on a phone.
 */
export function EasterEggs() {
  const [open, setOpen] = useState(false);

  const start = useCallback((trigger: string) => {
    setOpen((current) => {
      if (!current) trackEvent("easter_egg", { name: "peru", trigger });
      return true;
    });
  }, []);
  const stop = useCallback(() => setOpen(false), []);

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
        typed = (typed + key).slice(-4);
        if (WORDS.includes(typed)) {
          typed = "";
          start("typed_name");
        }
      }
    };
    const onEgg = (e: Event) => start((e as CustomEvent<EggDetail>).detail.trigger);
    window.addEventListener("keydown", onKey);
    window.addEventListener(EGG_EVENT, onEgg);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(EGG_EVENT, onEgg);
    };
  }, [start]);

  // The status stays mounted so screen readers announce the message; the
  // confetti and its visible bubble are decorative.
  return (
    <>
      <EggStatus>{open && "¡Arriba Perú!"}</EggStatus>
      {open && <PeruConfetti onDone={stop} />}
    </>
  );
}
