import { describe, expect, it } from "vitest";
import matter from "gray-matter";
// @ts-expect-error plain ESM script without type declarations
import { cleanSlideText, parseArgs, talkFrontmatter } from "./import-deck.mjs";

describe("import-deck", () => {
  it("reads the PDF path and flags", () => {
    expect(parseArgs(["deck.pdf", "--slug", "demo", "--title", "Demo talk", "--width", "1200"])).toEqual({
      pdf: "deck.pdf",
      slug: "demo",
      title: "Demo talk",
      width: 1200,
    });
    expect(() => parseArgs(["deck.pdf", "--slug"])).toThrow("--slug needs a value");
  });

  it("tidies extracted slide text", () => {
    expect(cleanSlideText("  Title  \n\n\n  a   b \f")).toBe("Title\na   b".replace("   ", " "));
  });

  it("writes frontmatter gray-matter reads back, with emoji kept readable", () => {
    const data = {
      title: 'Say "hi"',
      date: "2024-01-02",
      slides: [{ image: "/images/talks/x/01.webp", text: "🎓 Hello\n\nworld: yes" }, { image: "/images/talks/x/02.webp" }],
    };
    const out = talkFrontmatter(data);
    expect(out).toContain("🎓 Hello");
    expect(matter(out, {}).data).toEqual(data);
  });
});
