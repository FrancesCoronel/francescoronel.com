"use client";

import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import motion from "./egg-motion.module.css";

/**
 * Easter egg in the homepage headline: the 👋🏽 is a button that flips the
 * greeting between English and Spanish. Each press waves the hand and fades
 * the new words in. The server renders the English one, so nothing shifts on
 * load.
 */
export function HolaGreeting() {
  const [spanish, setSpanish] = useState(false);
  const [waves, setWaves] = useState(0);

  return (
    <>
      {spanish ? (
        <span key="es" lang="es" className={motion.fadeIn}>
          ¡Hola, soy{" "}
        </span>
      ) : (
        <span key="en" className={waves ? motion.fadeIn : undefined}>
          Hi, I&apos;m{" "}
        </span>
      )}
      <span className="whitespace-nowrap">
        Frances!{" "}
        <button
          type="button"
          aria-label={spanish ? "Switch the greeting to English" : "Switch the greeting to Spanish"}
          className="inline-block origin-[70%_70%] rounded transition-transform hover:rotate-12 active:-rotate-12 motion-reduce:transition-none"
          onClick={() => {
            trackEvent("easter_egg", { name: "hola", trigger: "hero_wave" });
            setSpanish(!spanish);
            setWaves(waves + 1);
          }}
        >
          <span key={waves} className={waves ? motion.wave : undefined}>
            👋🏽
          </span>
        </button>
      </span>
    </>
  );
}
