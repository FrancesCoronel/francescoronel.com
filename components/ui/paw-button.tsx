"use client";

import { CORGI_EVENT } from "@/components/ui/easter-eggs";

/** Footer credit for the two corgis; pressing it calls them over. */
export function PawButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(CORGI_EVENT))}
      className="rounded transition-colors hover:text-horchata-700 dark:hover:text-accent-light"
    >
      Supervised by Luna and Sueño <span aria-hidden="true">🐾</span>
    </button>
  );
}
