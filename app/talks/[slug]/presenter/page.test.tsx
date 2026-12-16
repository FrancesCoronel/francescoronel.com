import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getAllTalks, getTalk, type Talk } from "@/lib/talks";
import PresenterPage, { generateMetadata, generateStaticParams } from "./page";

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

const deck: Talk = {
  slug: "deck",
  title: "Deck",
  date: "2024-05-01",
  excerpt: "",
  slides: [
    { number: 1, image: "/images/talks/deck/01.webp", text: "Welcome", notes: "Say hi to the room" },
    { number: 2, text: "Thanks", mdx: "## Thanks" },
  ],
};

describe("app/talks/[slug]/presenter/page", () => {
  it("pre-renders a presenter view for every talk", () => {
    vi.mocked(getAllTalks).mockReturnValueOnce([deck]);
    expect(generateStaticParams()).toEqual([{ slug: "deck" }]);
  });

  it("keeps the presenter view out of search", async () => {
    vi.mocked(getTalk).mockReturnValueOnce(deck).mockReturnValueOnce(null);
    const meta = await generateMetadata({ params: Promise.resolve({ slug: "deck" }) });
    expect(meta.title).toBe("Deck (presenter view)");
    expect(meta.robots).toEqual({ index: false, follow: false });
    expect(await generateMetadata({ params: Promise.resolve({ slug: "gone" }) })).toEqual({});
  });

  it("shows the first slide, its notes and the next slide", async () => {
    vi.mocked(getTalk).mockReturnValueOnce(deck);
    const html = renderToStaticMarkup(await PresenterPage({ params: Promise.resolve({ slug: "deck" }) }));
    expect(html).toContain("Presenter view");
    expect(html).toContain("Say hi to the room");
    expect(html).toContain("Go to next slide, Slide 2: Thanks");
  });

  it("404s for an unknown deck", async () => {
    vi.mocked(getTalk).mockReturnValueOnce(null);
    await expect(PresenterPage({ params: Promise.resolve({ slug: "gone" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
