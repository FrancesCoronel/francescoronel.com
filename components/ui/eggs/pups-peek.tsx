"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggStatus } from "./egg-status";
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
  // The sticker loads on the first tap, so the peek waits for it and the
  // timer starts once it's shown.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!open || !ready) return;
    const timer = window.setTimeout(() => {
      setOpen(false);
      setReady(false);
    }, HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [open, ready]);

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
      <EggStatus>{open && "Luna and Sueño say hi!"}</EggStatus>
      {open && (
        <span
          className={`${ready ? styles.peek : styles.waiting} pointer-events-none fixed left-1/2 z-50 flex w-80 max-w-[85vw] flex-col items-center`}
          data-testid="pups-peek"
        >
          <span aria-hidden="true" className="mb-1 max-w-full rounded-2xl border border-line bg-surface-raised px-3 py-1 text-center text-xs font-semibold text-balance text-ink shadow-md sm:text-sm">
            Luna and Sueño say hi! 🐾
          </span>
          <Image
            src="/images/eggs/pups-peek.webp"
            alt=""
            aria-hidden="true"
            width={640}
            height={460}
            sizes="320px"
            className="h-auto w-full"
            loading="eager"
            onLoad={() => setReady(true)}
            onError={() => setReady(true)}
          />
        </span>
      )}
    </>
  );
}
