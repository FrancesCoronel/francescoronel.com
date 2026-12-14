import { describe, expect, it } from "vitest";
import { getBlogPostsByCategory } from "@/lib/content";
import { GET } from "./route";

describe("/llms-full.txt", () => {
  it("serves every essay in full as plain text", async () => {
    const res = GET();
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(res.headers.get("link")).toBe('<https://francescoronel.com/essays>; rel="canonical"');
    const text = await res.text();
    const essays = getBlogPostsByCategory("essays");
    expect(essays.length).toBeGreaterThan(0);
    for (const essay of essays) {
      expect(text).toContain(`# ${essay.title}\n`);
      expect(text).toContain(`- Canonical URL: https://francescoronel.com/posts/${essay.slug}`);
    }
  });
});
