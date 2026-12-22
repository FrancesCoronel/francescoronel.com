"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** How long an egg takes to animate away; keep in step with egg-motion.module.css. */
export const EXIT_MS = 250;

/**
 * Closing behavior shared by the Easter eggs that pop up over the page. While
 * one is open it goes away by itself after `hideAfterMs`, or sooner on Escape,
 * a tap anywhere outside its trigger, a tap on the egg itself or its ✕
 * (both call `close`). Either way it plays its exit animation for EXIT_MS
 * (`leaving` is true meanwhile) before `onClose` unmounts it.
 *
 * - `armed`: hold the timer until the egg is really showing (a sticker that is
 *   still loading).
 * - `restartKey`: restart the timer when it changes (another orange).
 * - `trigger`: taps on this element don't close the egg, since it opens it.
 * - `stay()`: call on a repeat tap to cancel a running exit and restart the
 *   timer.
 */
export function useEggDismiss({
  open,
  onClose,
  hideAfterMs,
  armed = true,
  restartKey,
  trigger,
}: {
  open: boolean;
  onClose: () => void;
  hideAfterMs?: number;
  armed?: boolean;
  restartKey?: unknown;
  trigger?: RefObject<HTMLElement | null>;
}) {
  const [leaving, setLeaving] = useState(false);
  const [round, setRound] = useState(0);
  const exit = useRef<number | undefined>(undefined);
  const onCloseRef = useRef(onClose);
  const openRef = useRef(open);

  useEffect(() => {
    onCloseRef.current = onClose;
    openRef.current = open;
  }, [onClose, open]);

  const close = useCallback(() => {
    if (!openRef.current || exit.current !== undefined) return;
    setLeaving(true);
    exit.current = window.setTimeout(() => {
      exit.current = undefined;
      setLeaving(false);
      onCloseRef.current();
    }, EXIT_MS);
  }, []);

  const stay = useCallback(() => {
    if (exit.current === undefined) return;
    window.clearTimeout(exit.current);
    exit.current = undefined;
    setLeaving(false);
    setRound((n) => n + 1);
  }, []);

  useEffect(() => () => window.clearTimeout(exit.current), []);

  useEffect(() => {
    if (!open || !armed || !hideAfterMs) return;
    const timer = window.setTimeout(close, hideAfterMs);
    return () => window.clearTimeout(timer);
  }, [open, armed, hideAfterMs, close, restartKey, round]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    // The egg's own card and ✕ close it on click instead, so the click doesn't
    // land on whatever is under them once they're gone.
    const onPointer = (e: PointerEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("[data-egg-popup]") || (target && trigger?.current?.contains(target))) return;
      close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [open, close, trigger]);

  return { leaving, close, stay };
}
