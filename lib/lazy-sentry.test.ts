// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }));
vi.mock("@/sentry.client.config", () => ({}));
vi.mock("@sentry/nextjs", () => ({ captureException }));

import { lazyLoadSentryOnError, loadSentry } from "./lazy-sentry";

const flush = () => new Promise((r) => setTimeout(r, 0));

function rejection(reason: unknown) {
  const event = new Event("unhandledrejection") as PromiseRejectionEvent;
  Object.defineProperty(event, "reason", { value: reason });
  return event;
}

describe("lazyLoadSentryOnError", () => {
  afterEach(() => vi.clearAllMocks());

  it("loads nothing until the page throws", async () => {
    const target = new EventTarget() as unknown as Window;
    const load = vi.fn();
    lazyLoadSentryOnError(target, load);
    await flush();
    expect(load).not.toHaveBeenCalled();
  });

  it("loads once on the first error and reports everything buffered while loading", async () => {
    const target = new EventTarget() as unknown as Window;
    const report = vi.fn();
    let resolve!: (r: typeof report) => void;
    const load = vi.fn(() => new Promise<typeof report>((r) => (resolve = r)));
    lazyLoadSentryOnError(target, load);

    const boom = new Error("boom");
    target.dispatchEvent(new ErrorEvent("error", { error: boom, message: "boom" }));
    target.dispatchEvent(new ErrorEvent("error", { message: "Script error." }));
    target.dispatchEvent(rejection("nope"));
    expect(load).toHaveBeenCalledTimes(1);

    resolve(report);
    await flush();
    expect(report).toHaveBeenCalledWith([boom, "Script error.", "nope"]);

    // Sentry's own handlers take over after it loads
    target.dispatchEvent(new ErrorEvent("error", { error: new Error("later") }));
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
    expect(report).toHaveBeenCalledTimes(1);
  });

  it("swallows a failed download instead of rejecting again", async () => {
    const target = new EventTarget() as unknown as Window;
    const load = vi.fn(() => Promise.reject(new Error("offline")));
    lazyLoadSentryOnError(target, load);
    target.dispatchEvent(rejection("first"));
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe("loadSentry", () => {
  it("initializes the SDK and reports each error", async () => {
    const report = await loadSentry();
    await report([new Error("a"), "b"]);
    expect(captureException).toHaveBeenCalledTimes(2);
    expect(captureException).toHaveBeenLastCalledWith("b");
  });
});
