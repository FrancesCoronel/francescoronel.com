import { describe, expect, it } from "vitest";
import matter from "gray-matter";
// @ts-expect-error plain ESM script without type declarations
import { parseArgs, slideTextFromLayout, talkFrontmatter } from "./import-deck.mjs";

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

  it("reads --text-only as a flag", () => {
    expect(parseArgs(["deck.pdf", "--text-only", "--slug", "demo"])).toEqual({ pdf: "deck.pdf", slug: "demo", width: 1600, "text-only": true });
  });

  describe("slideTextFromLayout", () => {
    const line = (x: number, y: number, ...words: string[]) =>
      `<line xMin="${x}" yMin="${y}" xMax="${x + 100}" yMax="${y + 40}">${words.map((w) => `<word>${w}</word>`).join("")}</line>`;
    const block = (...lines: string[]) => `<block xMin="0">${lines.join("")}</block>`;

    it("joins lines the slide wrapped back into one sentence", () => {
      const xml = block(line(0, 0, "To", "Type", "or"), line(0, 50, "Not", "To", "Type")) + block(line(0, 200, "1.", "Referenced", "a", "symbol/"), line(0, 250, "variable", "that's"), line(0, 300, "long-"), line(0, 350, "term"));
      expect(slideTextFromLayout(xml)).toBe("To Type or Not To Type\n1. Referenced a symbol/variable that's long-term");
    });

    it("starts a new line at each bullet, check mark or number, even in a column of its own", () => {
      const xml =
        block(line(0, 100, "•"), line(0, 150, "•")) +
        block(line(50, 100, "free", "&amp;", "open"), line(50, 150, "strict")) +
        block(line(0, 300, "✓"), line(0, 350, "2.")) +
        block(line(60, 298, "modular"), line(60, 352, "clean")) +
        block(line(0, 500, "•", "first"), line(0, 550, "•", "second"), line(0, 600, "   "));
      expect(slideTextFromLayout(xml)).toBe("• free & open\n• strict\n✓ modular\n2. clean\n• first\n• second");
    });

    it("gives nothing for a slide with no text", () => {
      expect(slideTextFromLayout('<page width="1920"></page>')).toBe("");
    });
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
