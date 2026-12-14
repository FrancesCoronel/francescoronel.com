import { describe, expect, it } from "vitest";
import { getAllBlogPosts } from "@/lib/content";
import { GET } from "./route";

describe("/llms.txt", () => {
  it("serves the hand-written template as plain text", async () => {
    const res = GET();
    expect(res.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    const text = await res.text();
    expect(text.startsWith("# Frances Coronel\n")).toBe(true);
    expect(text).toContain("## Flagship Writing");
    expect(text).toContain("## Work With Frances");
    expect(text).not.toContain("<!-- recent-writing -->");
  });

  it("lists the newest posts, newest first, before Work With Frances", async () => {
    const text = await GET().text();
    const newest = getAllBlogPosts()[0];
    const recent = text.indexOf("## Recent Writing");
    expect(recent).toBeGreaterThan(text.indexOf("## Flagship Writing"));
    expect(recent).toBeLessThan(text.indexOf("## Work With Frances"));
    expect(text).toContain(`(https://francescoronel.com/posts/${newest.slug})`);
  });
});
