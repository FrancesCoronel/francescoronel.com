"use client";

import type { ReactNode } from "react";
import { triggerEgg, type Egg } from "@/lib/eggs";

type EggButtonProps = {
  egg: Egg;
  /** Where this button lives, for the analytics event. */
  trigger: string;
  /** Accessible name when the children are only an emoji or symbol. */
  label?: string;
  className?: string;
  children: ReactNode;
};

/** A plain button that starts an Easter egg, so each one works by tap as well as by keyboard. */
export function EggButton({ egg, trigger, label, className, children }: EggButtonProps) {
  return (
    <button type="button" aria-label={label} onClick={() => triggerEgg(egg, trigger)} className={className}>
      {children}
    </button>
  );
}
