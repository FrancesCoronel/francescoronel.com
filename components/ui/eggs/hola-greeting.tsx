"use client";

import { useState } from "react";
import { trackEvent } from "@/lib/analytics";

/**
 * Easter egg in the homepage headline: the 👋🏽 is a button that flips the
 * greeting between English and Spanish. The server renders the English one, so
 * nothing shifts on load.
 */
export function HolaGreeting() {
  const [spanish, setSpanish] = useState(false);

  return (
    <>
      {spanish ? <span lang="es">¡Hola, soy </span> : <>Hi, I&apos;m </>}
      <span className="whitespace-nowrap">
        Frances!{" "}
        <button
          type="button"
          aria-label={spanish ? "Switch the greeting to English" : "Switch the greeting to Spanish"}
          className="inline-block origin-[70%_70%] rounded transition-transform hover:rotate-12 active:-rotate-12 motion-reduce:transition-none"
          onClick={() => {
            trackEvent("easter_egg", { name: "hola", trigger: "hero_wave" });
            setSpanish(!spanish);
          }}
        >
          👋🏽
        </button>
      </span>
    </>
  );
}
