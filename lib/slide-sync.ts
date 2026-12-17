/**
 * Keeps the deck player on /talks/<slug> and its presenter view at
 * /talks/<slug>/presenter on the same slide, across windows of the same browser
 * (BroadcastChannel, so nothing leaves the machine).
 *
 * - `go` says "I'm now on this slide"; every other window follows.
 * - `hello` is sent by a window that just opened; the others answer with `go`,
 *   so a presenter view opened mid-talk starts on the slide on screen.
 */

export type SlideSyncMessage = { type: "go"; index: number } | { type: "hello" };

export interface SlideSync {
  /** Tell the other windows which slide this one is on. */
  go(index: number): void;
  close(): void;
}

export function slideSyncChannelName(slug: string): string {
  return `talk-slides:${slug}`;
}

/**
 * Opens the channel for a deck. `onGo` runs when another window moves; `current`
 * answers a new window's hello. Returns null where BroadcastChannel is missing.
 */
export function openSlideSync(slug: string, onGo: (index: number) => void, current: () => number): SlideSync | null {
  if (typeof BroadcastChannel === "undefined") return null;
  const channel = new BroadcastChannel(slideSyncChannelName(slug));
  channel.onmessage = (e: MessageEvent<SlideSyncMessage>) => {
    const msg = e.data;
    if (msg?.type === "go" && Number.isInteger(msg.index)) onGo(msg.index);
    else if (msg?.type === "hello") channel.postMessage({ type: "go", index: current() } satisfies SlideSyncMessage);
  };
  channel.postMessage({ type: "hello" } satisfies SlideSyncMessage);
  return {
    go: (index) => channel.postMessage({ type: "go", index } satisfies SlideSyncMessage),
    close: () => channel.close(),
  };
}

/** Elapsed time as m:ss, or h:mm:ss past an hour. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}
