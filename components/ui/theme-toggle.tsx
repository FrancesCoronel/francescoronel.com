"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { trackEvent } from "@/lib/analytics";

const BEDTIME_MS = 4000;

/**
 * Late night for the visitor: 10 PM to 5 AM on their own clock. Adding
 * `?bedtime` to the URL counts as late at any hour, to preview the note.
 */
function isLate(date: Date) {
  if (new URLSearchParams(window.location.search).has("bedtime")) return true;
  const hour = date.getHours();
  return hour >= 22 || hour < 5;
}

/**
 * Easter egg: switching to dark mode late at night shows a short note from
 * Luna (the corgi, and the moon) for a few seconds.
 */
export function ThemeToggle() {
  // resolvedTheme is what's on screen, even when the choice is "system".
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [bedtime, setBedtime] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!bedtime) return;
    const timer = window.setTimeout(() => setBedtime(false), BEDTIME_MS);
    return () => window.clearTimeout(timer);
  }, [bedtime]);

  if (!mounted) {
    return (
      <button
        className="cursor-pointer rounded-full p-2 text-navy-600 transition-colors hover:bg-horchata-100 dark:text-white/70 dark:hover:bg-navy-800"
        aria-label="Toggle theme"
      >
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      </button>
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <>
      <button
        onClick={() => {
          const next = isDark ? "light" : "dark";
          // Picking the same look as the device goes back to following the
          // device, so a saved choice never pins the site against it.
          setTheme(next === systemTheme ? "system" : next);
          trackEvent("theme_change", { theme: next });
          if (next === "dark" && isLate(new Date())) {
            trackEvent("easter_egg", { name: "bedtime", trigger: "theme_toggle" });
            setBedtime(true);
          }
        }}
        className="cursor-pointer rounded-full p-2 text-navy-600 transition-colors hover:bg-horchata-100 dark:text-white/70 dark:hover:bg-navy-800"
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      >
        {isDark ? (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        ) : (
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        )}
      </button>
      {bedtime &&
        // In a portal so the mobile menu, which has its own stacking context, can't trap it.
        // It wraps on narrow phones and stays clear of the iPhone home bar.
        createPortal(
          <p
            role="status"
            className="pointer-events-none fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl text-center text-balance border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-lg"
          >
            Night owl? My corgi LunaNight owl? Luna&apos;s asleep, butapos;s asleep, but <span className="inline-block">stay as long as you like 🌙</span>
          </p>,
          document.body,
        )}
    </>
  );
}
