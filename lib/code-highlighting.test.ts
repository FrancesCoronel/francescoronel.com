import { describe, expect, it } from "vitest";
import { compileMDX } from "next-mdx-remote/rsc";
import { renderToStaticMarkup } from "react-dom/server";
import rehypePrettyCode from "rehype-pretty-code";
import {
  codeTheme,
  languageLabel,
  prettyCodeOptions,
} from "./code-highlighting";

async function render(source: string) {
  const { content } = await compileMDX({
    source,
    options: {
      mdxOptions: { rehypePlugins: [[rehypePrettyCode, prettyCodeOptions]] },
    },
  });
  return renderToStaticMarkup(content);
}

describe("code highlighting", () => {
  it("colors tokens with the --code-* variables, not fixed colors", async () => {
    const out = await render("```js\nconst answer = 42; // why\n```");
    expect(out).toContain('data-language="js"');
    expect(out).toContain("var(--code-keyword)");
    expect(out).toContain("var(--code-constant)");
    expect(out).toContain("var(--code-comment)");
    expect(out).not.toMatch(/color:#[0-9a-f]{3,6}/i);
  });

  it("uses only --code-* variables in the theme", () => {
    const colors = codeTheme.tokenColors!.map((t) => t.settings.foreground);
    for (const c of colors) expect(c).toMatch(/^var\(--code-[a-z]+\)$/);
  });

  it("gives fences without a language the same block, as plain text", async () => {
    const out = await render("```\nplain words\n```");
    expect(out).toContain('data-language="plaintext"');
    expect(out).toContain("data-line");
  });

  it("falls back to plain text for a language Shiki doesn't know", async () => {
    const out = await render("```notalanguage\nhello\n```");
    expect(out).toContain("hello");
  });

  it("leaves inline code alone", async () => {
    const out = await render("Run `npm ci` first.");
    expect(out).toContain("<code>npm ci</code>");
  });
});

describe("languageLabel", () => {
  it("names common languages", () => {
    expect(languageLabel("cpp")).toBe("C++");
    expect(languageLabel("html")).toBe("HTML");
    expect(languageLabel("JS")).toBe("JavaScript");
  });

  it("shows no label for plain text", () => {
    expect(languageLabel(undefined)).toBeUndefined();
    expect(languageLabel("plaintext")).toBeUndefined();
    expect(languageLabel("txt")).toBeUndefined();
  });

  it("upper-cases languages it has no name for", () => {
    expect(languageLabel("elixir")).toBe("ELIXIR");
  });
});
