import { describe, expect, it } from "vitest";
import { MAX_AGE_DAYS, isFresh } from "./fresh-posts.js";

const now = new Date("2026-12-16T12:00:00Z");

describe("fresh-posts", () => {
  it("treats a post dated today or this week as new", () => {
    expect(isFresh("2026-12-16", now)).toBe(true);
    expect(isFresh("2026-12-10", now)).toBe(true);
  });

  it("skips posts older than the window, like imported archive posts", () => {
    expect(MAX_AGE_DAYS).toBe(14);
    expect(isFresh("2026-11-01", now)).toBe(false);
    expect(isFresh("2021-11-18", now)).toBe(false);
  });

  it("accepts the Date objects gray-matter parses unquoted dates into", () => {
    expect(isFresh(new Date("2026-12-15"), now)).toBe(true);
    expect(isFresh(new Date("2015-03-01"), now)).toBe(false);
  });

  it("treats a post with no or an unreadable date as new", () => {
    expect(isFresh(undefined, now)).toBe(true);
    expect(isFresh("someday", now)).toBe(true);
  });
});
