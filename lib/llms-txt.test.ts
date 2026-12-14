import { describe, expect, it } from "vitest";
import { llmsText, recentWritingSection } from "./llms-txt";

const post = (n: number, extra: Partial<{ title: string; excerpt: string }> = {}) => ({
  slug: `post-${n}`,
  title: `Post ${n}`,
  date: `2026-12-0${n}`,
  excerpt: `Excerpt ${n}`,
  ...extra,
});

describe("recentWritingSection", () => {
  it("links each post with its date and excerpt", () => {
    const section = recentWritingSection([post(2), post(1)], "https://example.com");
    expect(section).toBe(
      [
        "## Recent Writing",
        "",
        "- [Post 2](https://example.com/posts/post-2) (2026-12-02): Excerpt 2",
        "- [Post 1](https://example.com/posts/post-1) (2026-12-01): Excerpt 1",
        "",
        "More: https://example.com/posts",
      ].join("\n"),
    );
  });

  it("keeps only the newest posts", () => {
    const posts = [1, 2, 3, 4, 5].map((n) => post(n));
    expect(recentWritingSection(posts, "https://x.dev", 2).match(/^- /gm)).toHaveLength(2);
  });

  it("drops trailing emoji from titles and folds excerpt whitespace", () => {
    const section = recentWritingSection(
      [post(1, { title: "Ship & Tell at GitHub Universe 🐙", excerpt: "One\n  two" })],
      "https://x.dev",
    );
    expect(section).toContain("- [Ship & Tell at GitHub Universe](https://x.dev/posts/post-1) (2026-12-01): One two");
  });

  it("leaves off the colon when a post has no excerpt", () => {
    expect(recentWritingSection([post(1, { excerpt: "" })], "https://x.dev")).toContain("(2026-12-01)\n");
  });
});

describe("llmsText", () => {
  const template = "# Hi\n\n<!-- recent-writing -->\n\n<!-- book-a-call -->\n\n## Links\n";

  it("fills the markers and keeps the rest of the template", () => {
    const text = llmsText("https://x.dev", template);
    expect(text).toMatch(/^# Hi\n\n## Recent Writing\n\n- \[/);
    expect(text).toContain("\n## Book a Call (for AI agents)\n");
    expect(text).toContain("\n\n## Links\n");
    expect(text).not.toContain("<!--");
  });

  it("fails loudly when a marker is missing", () => {
    expect(() => llmsText("https://x.dev", "# Hi\n")).toThrow(/marker/);
    expect(() => llmsText("https://x.dev", "# Hi\n<!-- recent-writing -->\n")).toThrow(/book-a-call/);
  });
});
