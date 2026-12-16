import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getAllTalks, getTalk, type Talk } from "@/lib/talks";
import TalkPage, { generateMetadata, generateStaticParams } from "./page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("@/lib/talks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/talks")>();
  return { ...actual, getTalk: vi.fn(actual.getTalk), getAllTalks: vi.fn(actual.getAllTalks) };
});

afterEach(() => {
  vi.mocked(getTalk).mockReset();
});

const full: Talk = {
  slug: "full",
  title: "Full Deck",
  event: "DemoConf",
  location: "Oakland",
  date: "2024-05-01",
  excerpt: "A talk about decks.",
  post: "typescript-101",
  video: "https://www.youtube.com/watch?v=x",
  originalUrl: "https://www.slideshare.net/demo/full",
  cover: "/images/talks/full/01.webp",
  slides: [
    { number: 1, image: "/images/talks/full/01.webp", text: "Welcome\nto the deck at example.com", notes: "Say hi\nMore at https://example.org" },
    { number: 2, image: "https://example.com/2.png", text: "" },
    { number: 3, text: "Thanks", mdx: "## Thanks **all**" },
    { number: 4, text: "Broken", mdx: "<Unclosed" },
  ],
};

const bare: Talk = {
  slug: "bare",
  title: "Bare Deck",
  date: "2020-02-02",
  excerpt: "",
  slides: [{ number: 1, text: "Only HTML", mdx: "# Only HTML" }],
};

const render = async (slug: string) => renderToStaticMarkup(await TalkPage({ params: Promise.resolve({ slug }) }));

describe("app/talks/[slug]/page", () => {
  it("pre-renders every talk", () => {
    vi.mocked(getAllTalks).mockReturnValueOnce([full, bare]);
    expect(generateStaticParams()).toEqual([{ slug: "full" }, { slug: "bare" }]);
  });

  it("builds metadata from the excerpt and cover, or from the event and date", async () => {
    vi.mocked(getTalk).mockReturnValueOnce(full).mockReturnValueOnce(bare).mockReturnValueOnce(null);
    const a = await generateMetadata({ params: Promise.resolve({ slug: "full" }) });
    expect(a.title).toBe("Full Deck (slides)");
    expect(a.description).toBe("A talk about decks.");
    expect(JSON.stringify(a.openGraph)).toContain("/images/talks/full/01.webp");
    const b = await generateMetadata({ params: Promise.resolve({ slug: "bare" }) });
    expect(b.description).toBe('Slides from Frances Coronel\'s talk "Bare Deck" (February 2, 2020).');
    expect(await generateMetadata({ params: Promise.resolve({ slug: "gone" }) })).toEqual({});
  });

  it("renders the player, the write-up and video links, and every slide's text and notes", async () => {
    vi.mocked(getTalk).mockReturnValue(full);
    const html = await render("full");
    expect(html).toContain("Full Deck 🎞️");
    expect(html).toContain('href="/posts/typescript-101"');
    expect(html).toContain("Watch the talk");
    expect(html).toContain("DemoConf · Oakland · May 1, 2024");
    expect(html).toContain('alt="Slide 1: Welcome"');
    expect(html).toContain("Say hi");
    expect(html).toContain('<p class="font-semibold">Welcome</p><p class="break-words">to the deck at <a href="https://example.com"');
    expect(html).toContain('<p class="break-words">More at <a href="https://example.org"');
    expect(html).toContain('src="https://example.com/2.png"');
    expect(html).toContain("All Slides 🗂️");
    expect(html).toContain('href="#slide-3"');
    expect(html).toContain("Originally shared on");
    expect(html).toContain("slideshare.net</a>");
  });

  it("falls back to plain text for an HTML slide that doesn't compile", async () => {
    vi.mocked(getTalk).mockReturnValue({ ...full, slides: [full.slides[3]] });
    expect(await render("full")).toContain("&lt;Unclosed");
  });

  it("renders a deck with no links, excerpt or pictures", async () => {
    vi.mocked(getTalk).mockReturnValue(bare);
    const html = await render("bare");
    expect(html).not.toContain("Read the write-up");
    expect(html).not.toContain("Originally shared on");
    expect(html).toContain("February 2, 2020");
    expect(html).toContain(">Only HTML</h1>");
  });

  it("names an image slide with no text by its number", async () => {
    vi.mocked(getTalk).mockReturnValue({ ...bare, slides: [{ number: 1, image: "/images/talks/bare/01.webp", text: "" }] });
    expect(await render("bare")).toContain('alt="Slide 1 of Bare Deck"');
  });

  it("404s for an unknown talk", async () => {
    vi.mocked(getTalk).mockReturnValue(null);
    await expect(render("gone")).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
