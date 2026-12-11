"use client";

import Image from "next/image";
import { useEffect } from "react";
import { CORGI_ART } from "@/lib/eggs";

const SHOW_MS = 5000;
const STILL_MS = 4000;

/**
 * Luna and Sueño pop up from the bottom of the screen, say hi and duck back
 * down. With reduced motion they simply appear for a few seconds. Decorative:
 * the message is announced once through a polite live region.
 */
export function CorgiHello({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(onDone, still ? STILL_MS : SHOW_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [onDone]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center overflow-hidden pt-4"
      data-testid="corgi-hello"
    >
      <div className="corgi-pop flex flex-col items-center">
        <p
          role="status"
          className="mb-2 rounded-full border border-line bg-surface-raised px-4 py-2 text-center text-sm font-semibold text-ink shadow-lg"
        >
          Luna and Sueño say hi 🐾
          <span className="block text-2xs font-normal text-ink-muted">Art by {CORGI_ART.credit}</span>
        </p>
        <Image
          src={CORGI_ART.src}
          alt=""
          width={CORGI_ART.width}
          height={CORGI_ART.height}
          sizes="(max-width: 640px) 208px, 288px"
          className="h-52 w-52 drop-shadow-xl sm:h-72 sm:w-72"
        />
      </div>
    </div>
  );
}
