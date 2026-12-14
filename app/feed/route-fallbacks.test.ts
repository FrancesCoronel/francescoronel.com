import { describe, expect, it, vi } from "vitest";
import type { Post } from "@/lib/types";

const base: Post = {
  slug: "a",
  title: "A",
  date: "2026-01-01",
  excerpt: "The excerpt.",
  featuredImage: "",
  categories: [],
  tags: [],
  organizations: [],
  skills: [],
  readingTime: "1 min",
  content: "",
  postType: "post",
};

vi.mock("@/lib/content", () => ({
  getAllPosts: (): Post[] => [
    { ...base, slug: "no-body" },
    { ...base, slug: "broken", content: "<div>\n\nunclosed" },
    { ...base, slug: "cdata", content: "Ends with ]]> inside", featuredImage: "https://cdn.example.com/a.png" },
  ],
}));

const { GET } = await import("./route");

describe("GET /feed fallbacks", () => {
  it("uses the excerpt when a post has no body or its MDX doesn't parse, and skips the image when there is none", async () => {
    const xml = await (await GET()).text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g)!;
    expect(items[0]).toContain("<p>The excerpt.</p>");
    expect(items[0]).not.toContain("<img");
    expect(items[0]).not.toContain("media:content");
    expect(items[1]).toContain("<p>The excerpt.</p>");
    expect(items[2]).toContain('<media:content url="https://cdn.example.com/a.png" medium="image"/>');
  });

  it("keeps a CDATA section from ending early", async () => {
    const xml = await (await GET()).text();
    expect(xml).toContain("Ends with ]]]]><![CDATA[> inside");
  });
});
