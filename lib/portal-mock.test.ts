import { describe, expect, it } from "vitest";
import { MOCK_CREDITS, MOCK_NOTES, mockSessions, portalDemoAllowed } from "./portal-mock";

describe("portal demo data", () => {
  it("keeps upcoming calls in the future and past calls in the past", () => {
    const now = Date.UTC(2026, 11, 22);
    for (const s of mockSessions(now)) {
      const future = Date.parse(s.start) > now;
      expect(future).toBe(s.status === "upcoming" || s.status === "pending");
    }
  });

  it("has notes only for past calls and a consistent credit count", () => {
    const past = mockSessions().filter((s) => s.status === "past").map((s) => s.uid);
    expect(Object.keys(MOCK_NOTES).every((uid) => past.includes(uid))).toBe(true);
    for (const c of MOCK_CREDITS) expect(c.bought - c.used).toBe(c.left);
  });

  it("is allowed only with demo=1 outside production", () => {
    expect(portalDemoAllowed("1", { VERCEL_ENV: "preview" })).toBe(true);
    expect(portalDemoAllowed("1", {})).toBe(true);
    expect(portalDemoAllowed("1", { VERCEL_ENV: "production" })).toBe(false);
    expect(portalDemoAllowed(undefined, {})).toBe(false);
    expect(portalDemoAllowed(["1"], {})).toBe(false);
  });
});
