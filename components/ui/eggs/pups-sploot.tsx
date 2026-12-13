"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import styles from "./pups-sploot.module.css";

const HIDE_MS = 4500;

/**
 * Easter egg on the 404 page: the thinking memoji is a button. Pressing it
 * slides in Frances's corgis, Luna and Sueño, splooted flat after searching for
 * the missing page. The sticker only loads once the egg is found; a polite
 * status line says how the search went.
 */
export function PupsSploot({ children }: { children: ReactNode }) {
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
        aria-label="Ask the pups to look for the page"
        className="mb-4 rounded-full transition-transform hover:scale-105 active:scale-95 motion-reduce:transition-none"
        onClick={() => {
          if (!open) trackEvent("easter_egg", { name: "pups_sploot", trigger: "not_found_memoji" });
          setOpen(true);
        }}
      >
        {children}
      </button>
      {open && (
        <span
          className={`${styles.sploot} pointer-events-none fixed left-1/2 z-50 flex w-80 max-w-[85vw] flex-col items-center`}
          data-testid="pups-sploot"
        >
          <span role="status" className="mb-1 max-w-full rounded-2xl border border-line bg-surface-raised px-3 py-1 text-center text-xs font-semibold text-balance text-ink shadow-md sm:text-sm">
            Luna and Sueño looked everywhere 🐾
          </span>
          <Image src="/images/eggs/pups-sploot.webp" alt="" aria-hidden="true" width={640} height={355} sizes="320px" className="h-auto w-full" />
        </span>
      )}
    </>
  );
}
