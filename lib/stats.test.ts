import { describe, expect, it, vi } from "vitest";
import { blogPostStat, roundDown } from "./stats";
import * as content from "@/lib/content";

vi.mock("@/lib/content", () => ({ getAllBlogPosts: vi.fn() }));

describe("roundDown", () => {
  it("rounds to the leading place value", () => {
    expect(roundDown(1234)).toBe(1000);
    expect(roundDown(456)).toBe(400);
    expect(roundDown(37)).toBe(30);
    expect(roundDown(7)).toBe(0);
  });
});

describe("blogPostStat", () => {
  it("rounds the post count down to the nearest ten", () => {
    vi.mocked(content.getAllBlogPosts).mockReturnValue(new Array(693) as ReturnType<typeof content.getAllBlogPosts>);
    expect(blogPostStat()).toBe("690+");
  });
});
