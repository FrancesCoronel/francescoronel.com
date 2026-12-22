import { describe, expect, it } from "vitest";
import { llmsFullText, mdxToMarkdown, postMarkdownPath, postToMarkdown } from "./post-markdown";
import type { Post } from "./types";

const post = (overrides: Partial<Post> = {}): Post => ({
  slug: "my-post",
  title: "My Post",
  date: "2026-01-02",
  excerpt: "What the post is about.",
  featuredImage: "",
  categories: ["engineering"],
  tags: ["ai"],
  organizations: [],
  skills: [],
  readingTime: "1 min read",
  content: "Hello **world**.",
  postType: "post",
  ...overrides,
});

describe("postMarkdownPath", () => {
  it("adds .md to the post URL", () => {
    expect(postMarkdownPath("my-post")).toBe("/posts/my-post.md");
  });
});

describe("mdxToMarkdown", () => {
  it("turns a self-closing component with a URL into a link and drops one without", () => {
    const md = mdxToMarkdown(
      'Before\n\n<LinkedInEmbed shareId="1" url="https://www.linkedin.com/posts/x" />\n\n<Divider />\n\nAfter'
    );
    expect(md).toBe("Before\n\n[https://www.linkedin.com/posts/x](https://www.linkedin.com/posts/x)\n\nAfter");
  });

  it("uses a title or alt attribute as the link text, and reads {'...'} values", () => {
    expect(mdxToMarkdown("<Video title='Demo' src={\"https://example.com/v.mp4\"} />")).toBe(
      "[Demo](https://example.com/v.mp4)"
    );
    expect(mdxToMarkdown('<Figure alt="Chart" href="https://example.com/c.png"/>')).toBe(
      "[Chart](https://example.com/c.png)"
    );
  });

  it("unwraps paired components and keeps their Markdown children", () => {
    const md = mdxToMarkdown('<CardList label="insult">\n\n- One\n- Two\n\n</CardList>');
    expect(md).toBe("- One\n- Two");
  });

  it("drops ESM lines and JSX comments but keeps HTML", () => {
    const md = mdxToMarkdown(
      'import X from "y";\nexport const meta = {};\n{/* note */}\n<div align="center">Hi</div>'
    );
    expect(md).toBe('<div align="center">Hi</div>');
  });

  it("leaves fenced code blocks untouched", () => {
    const code = "```tsx\nimport { A } from \"a\";\n<Card title=\"x\" />\n```";
    expect(mdxToMarkdown(`Text\n\n${code}\n\n<Gone />`)).toBe(`Text\n\n${code}`);
  });
});

describe("postToMarkdown", () => {
  it("puts the title, dates and canonical URL above the body", () => {
    const md = postToMarkdown(post({ updated: "2026-02-03" }));
    expect(md).toBe(
      [
        "# My Post",
        "",
        "- Author: Frances Coronel",
        "- Published: 2026-01-02",
        "- Updated: 2026-02-03",
        "- Canonical URL: https://francescoronel.com/posts/my-post",
        "- Categories: engineering",
        "- Tags: ai",
        "",
        "> What the post is about.",
        "",
        "Hello **world**.",
        "",
      ].join("\n")
    );
  });

  it("leaves out empty fields", () => {
    const md = postToMarkdown(post({ excerpt: "", categories: [], tags: [] }));
    expect(md).not.toContain("Updated:");
    expect(md).not.toContain("Categories:");
    expect(md).not.toContain("Tags:");
    expect(md).not.toContain("> ");
  });

  it("builds a project post from its tagline, highlights and links", () => {
    const md = postToMarkdown(
      post({
        postType: "project",
        content: "",
        tagline: "A directory.",
        highlights: ["Open source", "Used by many"],
        projectUrl: "https://example.com",
        github: "o/r",
      })
    );
    expect(md).toContain("A directory.\n\n- Open source\n- Used by many\n\nLinks: [Project](https://example.com), [GitHub](https://github.com/o/r)");
  });

  it("handles a project post with nothing but a title", () => {
    expect(postToMarkdown(post({ postType: "project", content: "", excerpt: "" }))).toMatch(/Tags: ai\n\n\n$/);
  });
});

describe("llmsFullText", () => {
  it("puts an intro first, then each essay in full, separated by rules", () => {
    const text = llmsFullText([post({ slug: "a", title: "A" }), post({ slug: "b", title: "B" })]);
    expect(text.startsWith("# Frances Coronel: essays in full\n")).toBe(true);
    expect(text).toContain("https://francescoronel.com/llms.txt");
    expect(text.split("\n---\n")).toHaveLength(3);
    expect(text.indexOf("# A\n")).toBeLessThan(text.indexOf("# B\n"));
    expect(text).toContain("- Canonical URL: https://francescoronel.com/posts/b");
  });
});
