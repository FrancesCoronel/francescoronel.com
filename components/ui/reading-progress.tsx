"use client";

import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { EggStatus } from "./eggs/egg-status";

const WAVE_MS = 4000;

/**
 * The reading progress bar on posts. Easter egg: the first time someone
 * scrolls to the end of the post itself (the `data-post-end` marker after the
 * body, so tags, related posts and the footer don't have to be scrolled past),
 * a small robot waves from the bottom of the screen for a few seconds. Pages
 * without the marker fall back to the end of the page.
 */
export function ReadingProgress() {
  const [progress, setProgress] = useState(0);
  const [waving, setWaving] = useState(false);

  useEffect(() => {
    let waved = false;
    const measure = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const next = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
      setProgress(next);
      return next;
    };
    const reachedEnd = (progress: number) => {
      const end = document.querySelector("[data-post-end]");
      return end ? end.getBoundingClientRect().top <= window.innerHeight : progress >= 99;
    };
    const onScroll = () => {
      if (reachedEnd(measure()) && !waved) {
        waved = true;
        trackEvent("easter_egg", { name: "robot", trigger: "post_end" });
        setWaving(true);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!waving) return;
    const timer = window.setTimeout(() => setWaving(false), WAVE_MS);
    return () => window.clearTimeout(timer);
  }, [waving]);

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 z-50 h-0.5 bg-horchata-400 transition-[width] duration-75 dark:bg-horchata-500"
        style={{ width: `${progress}%` }}
      />
      <EggStatus>{waving && "You read the whole thing"}</EggStatus>
      {waving && (
        <p
          aria-hidden="true"
          className="pointer-events-none fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface-raised px-4 py-2 text-sm font-semibold text-ink shadow-lg"
        >
          <span className="inline-block motion-safe:animate-bounce">
            🤖
          </span>
          You read the whole thing 🙌🏽
        </p>
      )}
    </>
  );
}
