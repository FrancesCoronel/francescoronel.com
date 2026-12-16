import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getAllTalks, type Talk } from "@/lib/talks";
import TalksPage, { metadata } from "./page";

vi.mock("@/lib/talks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/talks")>();
  return { ...actual, getAllTalks: vi.fn(actual.getAllTalks) };
});

const talk = (slug: string, extra: Partial<Talk>): Talk => ({
  slug,
  title: slug,
  date: "2024-01-01",
  excerpt: "",
  slides: [{ number: 1, text: "x" }],
  ...extra,
});

describe("app/talks/page", () => {
  it("has metadata for the slides index", () => {
    expect(metadata.title).toBe("Slides");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/talks");
  });

  it("lists every deck with its cover, event, date and slide count", () => {
    vi.mocked(getAllTalks).mockReturnValueOnce([
      talk("local", { cover: "/images/talks/local/01.webp", event: "DemoConf" }),
      talk("remote", { cover: "https://example.com/cover.png" }),
      talk("plain", {}),
    ]);
    const html = renderToStaticMarkup(<TalksPage />);
    expect(html).toContain("Slides 🎞️");
    expect(html).toContain('href="/talks/local"');
    expect(html).toContain("DemoConf · January 1, 2024");
    expect(html).toContain('src="https://example.com/cover.png"');
    expect(html).toContain("1 slides");
  });

  it("lists the real decks", () => {
    expect(renderToStaticMarkup(<TalksPage />)).toContain('href="/talks/typescript-101"');
  });
});
