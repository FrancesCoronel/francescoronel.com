import { describe, expect, it } from "vitest";
import { MAX_CHARS, buildPost, thumbnailSources } from "./crosspost-bluesky.js";

const url = "https://francescoronel.com/posts/a-title";

describe("crosspost-bluesky", () => {
  it("posts the intro, then the full post URL as a link", () => {
    const { text, facets } = buildPost({ title: "A title", intro: "Why agents need tracing 👩🏽‍💻", url });
    expect(text).toBe(`Why agents need tracing 👩🏽‍💻\n\n${url}`);
    const bytes = Buffer.from(text, "utf8");
    const { byteStart, byteEnd } = facets[0].index;
    expect(bytes.subarray(byteStart, byteEnd).toString("utf8")).toBe(url);
    expect(facets[0].features).toEqual([{ $type: "app.bsky.richtext.facet#link", uri: url }]);
  });

  it("falls back to the title and stays under the length limit", () => {
    expect(buildPost({ title: "Just a title", intro: "", url }).text).toBe(`Just a title\n\n${url}`);
    const long = buildPost({ title: "T", intro: "word ".repeat(200), url }).text;
    expect(long.length).toBeLessThanOrEqual(MAX_CHARS);
    expect(long.endsWith(`…\n\n${url}`)).toBe(true);
  });

  it("tries a card-sized image first, then the original", () => {
    expect(thumbnailSources("/images/blog/a.jpg")).toEqual([
      "https://francescoronel.com/_next/image?url=%2Fimages%2Fblog%2Fa.jpg&w=1200&q=70",
      "https://www.francescoronel.com/images/blog/a.jpg",
    ]);
    expect(thumbnailSources("https://cdn.example.com/a.png")[1]).toBe("https://cdn.example.com/a.png");
    expect(thumbnailSources("")).toEqual([]);
    expect(thumbnailSources(undefined)).toEqual([]);
  });
});
