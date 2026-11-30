import { afterEach, describe, expect, it, vi } from "vitest";
import { clientIp, createRateLimiter } from "./rate-limit";

afterEach(() => vi.useRealTimers());

describe("createRateLimiter", () => {
  it("allows up to the limit per key, then blocks until the window ends", () => {
    vi.useFakeTimers();
    const limited = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(limited("a")).toBe(false);
    expect(limited("a")).toBe(false);
    expect(limited("a")).toBe(true);
    expect(limited("b")).toBe(false);
    vi.advanceTimersByTime(1001);
    expect(limited("a")).toBe(false);
  });
});

describe("clientIp", () => {
  it("reads the first forwarded address", () => {
    const req = new Request("https://x.test", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } });
    expect(clientIp(req)).toBe("1.2.3.4");
    expect(clientIp(new Request("https://x.test"))).toBe("unknown");
  });
});
