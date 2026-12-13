"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import styles from "./pups-peek.module.css";

const HIDE_MS = 4000;

/**
 * Easter egg in the footer: the "Supervised by Luna & Sueño" credit is a
 * button. Pressing it makes the two corgis (stickers made from Frances's photos
 * of them) peek up over the bottom edge of the screen and say hi. The sticker
 * only loads once the egg is found; a polite status line says who showed up.
 */
export function PupsPeek() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setOpen(false), HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="rounded underline decoration-dotted underline-offset-2 transition-colors hover:text-navy-900 dark:hover:text-white"
        onClick={() => {
          if (!open) trackEvent("easter_egg", { name: "pups_peek", trigger: "footer_pups" });
          setOpen(true);
        }}
      >
        Supervised by Luna &amp; Sueño 🐾
      </button>
      {open && (
        <span
          className={`${styles.peek} pointer-events-none fixed left-1/2 z-50 flex w-80 max-w-[85vw] flex-col items-center`}
          data-testid="pups-peek"
        >
          <span role="status" className="mb-1 whitespace-nowrap rounded-full border border-line bg-surface-raised px-3 py-1 text-xs font-semibold sm:text-sm text-ink shadow-md">
            Luna and Sueño say hi! 🐾
          </span>
          <Image src="/images/eggs/pups-peek.webp" alt="" aria-hidden="true" width={640} height={460} sizes="320px" className="h-auto w-full" />
        </span>
      )}
    </>
  );
}
