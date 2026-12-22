"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggClose } from "./egg-close";
import motion from "./egg-motion.module.css";
import { EggStatus } from "./egg-status";
import styles from "./pups-peek.module.css";
import { useEggDismiss } from "./use-egg-dismiss";

const HIDE_MS = 4000;

/**
 * Easter egg in the footer: the "Supervised by Luna & Sueño" credit is a
 * button. Pressing it makes the two corgis (stickers made from Frances's photos
 * of them) peek up over the bottom edge of the screen and say hi. The sticker
 * only loads once the egg is found; a polite status line says who showed up.
 * They duck back down by themselves, or sooner on Escape, the ✕ or a tap.
 */
export function PupsPeek() {
  const [open, setOpen] = useState(false);
  // The sticker loads on the first tap, so the peek waits for it and the
  // timer starts once it's shown.
  const [ready, setReady] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const { leaving, close } = useEggDismiss({
    open,
    onClose: () => {
      setOpen(false);
      setReady(false);
    },
    hideAfterMs: HIDE_MS,
    armed: ready,
    trigger: button,
  });

  return (
    <>
      <button
        ref={button}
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
          className={`${ready ? styles.peek : styles.waiting} ${leaving ? motion.duck : ""} fixed left-1/2 z-50 flex w-80 max-w-[85vw] flex-col items-center`}
          data-testid="pups-peek"
          data-egg-popup=""
          onClick={close}
        >
          <span className="relative mb-1 max-w-full">
            <span
              aria-hidden="true"
              className={`${ready ? motion.pop : ""} block rounded-2xl border border-line bg-surface-raised px-3 py-1 text-center text-xs font-semibold text-balance text-ink shadow-md [animation-delay:0.3s] sm:text-sm`}
            >
              Luna and Sueño say hi! 🐾
            </span>
            <EggClose label="Send Luna and Sueño back down" close={close} />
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
