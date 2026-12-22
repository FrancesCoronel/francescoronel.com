import { afterEach, describe, expect, it, vi } from "vitest";
import { formatElapsed, openSlideSync, slideSyncChannelName } from "./slide-sync";

const opened: { close(): void }[] = [];
const open = (...args: Parameters<typeof openSlideSync>) => {
  const sync = openSlideSync(...args)!;
  opened.push(sync);
  return sync;
};
const settle = () => new Promise((r) => setTimeout(r, 20));

afterEach(() => {
  opened.splice(0).forEach((s) => s.close());
  vi.unstubAllGlobals();
});

describe("openSlideSync", () => {
  it("moves other windows of the same deck, not other decks", async () => {
    const onA = vi.fn();
    const onOther = vi.fn();
    const a = open("demo", onA, () => 0);
    open("demo", vi.fn(), () => 0);
    open("other", onOther, () => 0);
    const watcher = vi.fn();
    open("demo", watcher, () => 0);
    await settle();
    watcher.mockClear();

    a.go(4);
    await settle();
    expect(watcher).toHaveBeenCalledWith(4);
    expect(onA).not.toHaveBeenCalledWith(4);
    expect(onOther).not.toHaveBeenCalled();
  });

  it("answers a new window with the slide on screen", async () => {
    open("intro", vi.fn(), () => 6);
    const late = vi.fn();
    open("intro", late, () => 0);
    await settle();
    expect(late).toHaveBeenCalledWith(6);
  });

  it("ignores messages it doesn't understand", async () => {
    const onGo = vi.fn();
    open("noise", onGo, () => 0);
    const raw = new BroadcastChannel(slideSyncChannelName("noise"));
    raw.postMessage({ type: "go", index: "3" });
    raw.postMessage(null);
    await settle();
    raw.close();
    expect(onGo).not.toHaveBeenCalled();
  });

  it("does nothing where BroadcastChannel is missing", () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    expect(openSlideSync("demo", vi.fn(), () => 0)).toBeNull();
  });
});

describe("formatElapsed", () => {
  it("shows minutes and seconds, and hours past an hour", () => {
    expect(formatElapsed(0)).toBe("0:00");
    expect(formatElapsed(65_400)).toBe("1:05");
    expect(formatElapsed(3_725_000)).toBe("1:02:05");
    expect(formatElapsed(-5)).toBe("0:00");
  });
});
