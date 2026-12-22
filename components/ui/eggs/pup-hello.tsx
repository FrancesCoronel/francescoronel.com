"use client";

import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggClose } from "./egg-close";
import motion from "./egg-motion.module.css";
import { EggStatus } from "./egg-status";
import styles from "./pup-hello.module.css";
import { useEggDismiss } from "./use-egg-dismiss";

const HIDE_MS = 4000;

/**
 * Easter egg on the "right now" pups chip: pressing it brings up a card with
 * the sticker of Luna and Sueño sitting together and a heart. Pressing again
 * while they're showing boops them, and the status line counts the boops. The
 * sticker only loads on the first press, so the card waits for it before it
 * rises. The pups are decorative; a polite status line says hi. The card
 * slides away by itself, or sooner on Escape, the ✕ or a tap elsewhere.
 */
export function PupHello({
  children,
  label = "Say hi to Luna and Sueño",
  trigger = "pups_chip",
  className,
}: {
  children: ReactNode;
  label?: string;
  trigger?: string;
  className?: string;
}) {
  const [boops, setBoops] = useState(0);
  const open = boops > 0;
  const [ready, setReady] = useState(false);

  const button = useRef<HTMLButtonElement>(null);
  // Boops don't restart the timer, so the card always leaves HIDE_MS after it shows.
  const { leaving, close, stay } = useEggDismiss({
    open,
    onClose: () => {
      setBoops(0);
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
        aria-label={label}
        className={className}
        onClick={() => {
          if (!open) trackEvent("easter_egg", { name: "pup_hello", trigger });
          stay();
          setBoops((n) => n + 1);
        }}
      >
        {children}
      </button>
      <EggStatus>
        {open && (boops === 1 ? "Luna and Sueño say hi" : `${boops - 1} ${boops === 2 ? "boop" : "boops"}`)}
      </EggStatus>
      {open && (
        <span
          className={`${ready ? styles.card : styles.waiting} ${leaving ? motion.sink : ""} fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 flex w-72 max-w-[calc(100vw-2rem)] flex-col items-center rounded-2xl border border-line bg-surface-raised px-5 py-3 shadow-lg`}
          data-testid="pup-hello"
          data-egg-popup=""
          onClick={close}
        >
          <EggClose label="Close Luna and Sueño" close={close} />
          <span aria-hidden="true" className="relative block w-56 max-w-full">
            <Image
              key={boops}
              src="/images/eggs/pups-sitting.webp"
              alt=""
              width={640}
              height={511}
              sizes="224px"
              className={`h-auto w-full ${boops > 1 ? styles.boopPups : ""}`}
              loading="eager"
              onLoad={() => setReady(true)}
              onError={() => setReady(true)}
            />
            <span className={`${styles.heart} absolute -top-2 left-1/2`}>❤️</span>
          </span>
          <span aria-hidden="true" className="mt-2 text-center text-sm font-semibold text-ink">
            {boops === 1 ? (
              "Luna and Sueño say hi 🐾"
            ) : (
              <span key={boops} className={styles.boop}>
                {boops - 1} {boops === 2 ? "boop" : "boops"} 🐾
              </span>
            )}
          </span>
        </span>
      )}
    </>
  );
}
