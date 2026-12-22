import { describe, expect, it, vi } from "vitest";
import cache from "@/content/link-previews.json";
import { getPost, getPostSlugs } from "./content";
import {
  collectPreviewUrls,
  decodeHtmlEntities,
  extractInstagramId,
  extractSpotifyEmbed,
  extractTweetId,
  extractYouTubeId,
  fetchLinkPreview,
  getCachedLinkPreview,
  isExternalHref,
  isPreviewCardUrl,
  type LinkPreviewCache,
  MAX_HEAD_BYTES,
  parseLinkPreview,
} from "./link-previews";

const URL_ = "https://www.example.com/article";

describe("embed and card detection", () => {
  it("pulls IDs out of tweet, YouTube, Instagram and Spotify links", () => {
    expect(extractTweetId("https://x.com/fvc/status/123")).toBe("123");
    expect(extractTweetId("https://example.com")).toBeNull();
    expect(extractYouTubeId("https://youtu.be/abc_1")).toBe("abc_1");
    expect(extractYouTubeId("https://www.youtube.com/shorts/xyz")).toBe("xyz");
    expect(extractYouTubeId("https://example.com")).toBeNull();
    expect(extractInstagramId("https://www.instagram.com/reel/Ab-1/")).toBe("Ab-1");
    expect(extractInstagramId("https://example.com")).toBeNull();
    expect(extractSpotifyEmbed("https://open.spotify.com/episode/6X7q1lqZ1jysvNVknSG8fe?si=x")).toEqual({
      kind: "episode",
      id: "6X7q1lqZ1jysvNVknSG8fe",
    });
    expect(extractSpotifyEmbed("https://open.spotify.com/show/7l8cX4bI4aLvWqIr4lqzXh")).toEqual({
      kind: "show",
      id: "7l8cX4bI4aLvWqIr4lqzXh",
    });
    expect(extractSpotifyEmbed("https://example.com")).toBeNull();
  });

  it("only gives external, non-embed links a card", () => {
    expect(isExternalHref("//example.com")).toBe(true);
    expect(isExternalHref("/posts/x")).toBe(false);
    expect(isPreviewCardUrl(URL_)).toBe(true);
    expect(isPreviewCardUrl("/posts/x")).toBe(false);
    expect(isPreviewCardUrl("https://twitter.com/fvc/status/1")).toBe(false);
    expect(isPreviewCardUrl("https://youtu.be/abc")).toBe(false);
    expect(isPreviewCardUrl("https://instagram.com/p/abc")).toBe(false);
    expect(isPreviewCardUrl("https://open.spotify.com/episode/6X7q1lqZ1jysvNVknSG8fe")).toBe(false);
  });
});

describe("collectPreviewUrls", () => {
  it("finds bare URLs that render as cards, and nothing else", async () => {
    const source = [
      "Intro https://news.example.com/a and more.",
      "",
      "https://news.example.com/a",
      "",
      "[labelled](https://example.com/labelled)",
      "",
      "https://youtu.be/abc",
      "",
      "[https://example.com/b](https://example.com/b)",
      "",
      "```",
      "https://example.com/in-code",
      "```",
    ].join("\n");
    expect(await collectPreviewUrls(source)).toEqual([
      "https://news.example.com/a",
      "https://example.com/b",
    ]);
  });

  it("returns nothing for a post that doesn't compile (it renders as plain text)", async () => {
    expect(await collectPreviewUrls("https://example.com/x\n\n<Broken")).toEqual([]);
  });
});

describe("content/link-previews.json", () => {
  it("has a preview for every bare URL in a post, so builds never fetch one", async () => {
    // Parsing all ~700 posts keeps a CPU busy for seconds and slowed timing-sensitive
    // tests running alongside it. A quick scan finds every URL that could be a card's
    // (anything not in a link destination or attribute); only posts where one of those
    // isn't cached get parsed. A parsed URL that differs from its raw text (trailing
    // punctuation, entities) shows up here as an uncached raw URL, so its post is parsed.
    const RAW_URL = /(?<![("'=\w:/])(?:https?:)?\/\/[^\s<>()[\]"'`]+/g;
    const missing: string[] = [];
    for (const slug of getPostSlugs()) {
      const content = getPost(slug)?.content;
      if (!content) continue;
      const raw = [...content.matchAll(RAW_URL)].map((m) => m[0]).filter(isPreviewCardUrl);
      if (raw.every((url) => getCachedLinkPreview(url) !== undefined)) continue;
      for (const url of await collectPreviewUrls(content)) {
        if (getCachedLinkPreview(url) === undefined) missing.push(`${slug}: ${url}`);
      }
    }
    // Fix with `npm run links:refresh`, then commit content/link-previews.json
    expect(missing).toEqual([]);
  }, 30_000);

  it("stores card text and image URLs decoded, so nothing shows an HTML entity", () => {
    const encoded = Object.entries(cache as LinkPreviewCache).flatMap(([url, card]) =>
      Object.entries(card ?? {})
        .filter(([, value]) => typeof value === "string" && /&(#x?[0-9a-f]+|[a-z]+);/i.test(value))
        .map(([field]) => `${url}: ${field}`)
    );
    expect(encoded).toEqual([]);
  });

  it("tells a cached plain link apart from a URL it has never seen", () => {
    expect(getCachedLinkPreview("https://not-in-the-cache.example.com/")).toBeUndefined();
  });
});

describe("decodeHtmlEntities", () => {
  it("decodes named, decimal and hex entities in one pass", () => {
    expect(decodeHtmlEntities("Tom &amp; Jerry&#39;s &#x27;show&#X27; &nbsp;&QUOT;&#128512;&hellip;")).toBe(
      "Tom & Jerry's 'show' \u00a0\"😀…"
    );
    expect(decodeHtmlEntities("&amp;lt;")).toBe("&lt;");
  });

  it("leaves unknown and out-of-range entities alone", () => {
    expect(decodeHtmlEntities("&copyx; &#x110000; &#9999999; a & b")).toBe("&copyx; &#x110000; &#9999999; a & b");
  });
});

describe("parseLinkPreview", () => {
  it("reads Open Graph tags and decodes entities", () => {
    expect(
      parseLinkPreview(
        `<meta property="og:title" content="Tom &amp; Jerry &lt;3 &#039;cheese&#039;">
         <meta property="og:description" content="A &quot;classic&quot; &apos;cartoon&apos; &#65; &gt;">
         <meta property="og:image" content="https://img.example.com/og.png">
         <meta property="og:site_name" content="Example News">`,
        URL_
      )
    ).toEqual({
      title: "Tom & Jerry <3 'cheese'",
      description: `A "classic" 'cartoon' A >`,
      image: "https://img.example.com/og.png",
      siteName: "Example News",
    });
  });

  it("decodes entities in og:image so query strings keep working", () => {
    const html = `<meta property="og:title" content="Img"><meta property="og:image" content="https://img.example.com/a?w=1&amp;h=2&#038;q=3">`;
    expect(parseLinkPreview(html, URL_)?.image).toBe("https://img.example.com/a?w=1&h=2&q=3");
  });

  it("resolves a relative og:image against the final URL, and drops one that can't be parsed", () => {
    const rel = `<meta property="og:title" content="Rel"><meta property="og:image" content="/img/og.png">`;
    expect(parseLinkPreview(rel, URL_)?.image).toBe("https://www.example.com/img/og.png");
    expect(parseLinkPreview(rel, URL_, "https://moved.example.com/x")?.image).toBe(
      "https://moved.example.com/img/og.png"
    );
    const bad = `<meta property="og:title" content="Bad"><meta property="og:image" content="http://[bad">`;
    expect(parseLinkPreview(bad, URL_)?.image).toBeNull();
  });

  it("reads content-first meta tags and Twitter fallbacks, with the hostname as site name", () => {
    expect(
      parseLinkPreview(
        `<meta content="Tweet title" name="twitter:title">
         <meta content="Tweet description" name="twitter:description">
         <meta content="https://img.example.com/tw.png" name="twitter:image">`,
        URL_
      )
    ).toEqual({
      title: "Tweet title",
      description: "Tweet description",
      image: "https://img.example.com/tw.png",
      siteName: "example.com",
    });
  });

  it("falls back to <title> and the plain description, and needs a title", () => {
    expect(
      parseLinkPreview(`<title>Plain Title</title><meta name="description" content="Plain">`, URL_)
    ).toMatchObject({ title: "Plain Title", description: "Plain", image: null });
    expect(parseLinkPreview(`<title>Only</title>`, URL_)?.description).toBe("");
    expect(parseLinkPreview(`<body>nothing here</body>`, URL_)).toBeNull();
  });
});

function streamOf(chunks: string[], onCancel = vi.fn()) {
  const encoder = new TextEncoder();
  let i = 0;
  return {
    onCancel,
    body: new ReadableStream<Uint8Array>({
      pull(controller) {
        if (i < chunks.length) controller.enqueue(encoder.encode(chunks[i++]));
        else controller.close();
      },
      cancel: onCancel,
    }, { highWaterMark: 0 }),
    read: () => i,
  };
}

function respond(body: BodyInit | null, init: ResponseInit = {}, url?: string) {
  const res = new Response(body, { headers: { "content-type": "text/html" }, ...init });
  if (url) Object.defineProperty(res, "url", { value: url });
  return vi.fn().mockResolvedValue(res) as unknown as typeof fetch;
}

describe("fetchLinkPreview", () => {
  it("reads only the <head> and stops downloading there", async () => {
    const stream = streamOf([
      `<html><head><meta property="og:title" content="Head only">`,
      `<meta property="og:image" content="/og.png"></head>`,
      `<body>${"x".repeat(1000)}</body>`,
      "never read",
    ]);
    const fetchMock = respond(stream.body, {}, "https://www.example.com/final");

    const preview = await fetchLinkPreview(URL_, fetchMock);
    expect(preview).toMatchObject({ title: "Head only", image: "https://www.example.com/og.png" });
    expect(stream.read()).toBe(2);
    expect(stream.onCancel).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith(
      URL_,
      expect.objectContaining({ headers: expect.objectContaining({ Accept: "text/html,application/xhtml+xml" }) })
    );
  });

  it("stops at MAX_HEAD_BYTES when a page never closes its head", async () => {
    const big = "y".repeat(MAX_HEAD_BYTES / 2);
    const stream = streamOf([`<title>Huge</title>${big}`, big, big, big]);
    expect(await fetchLinkPreview(URL_, respond(stream.body))).toMatchObject({ title: "Huge" });
    expect(stream.read()).toBe(2);
  });

  it("reads a short page to the end, including one with no content type", async () => {
    expect(await fetchLinkPreview(URL_, respond("<title>Short</title>"))).toMatchObject({ title: "Short" });
    const untyped = streamOf(["<title>Untyped</title>"]);
    expect(await fetchLinkPreview(URL_, respond(untyped.body, { headers: {} }))).toMatchObject({ title: "Untyped" });
  });

  it("skips non-HTML links without reading the body", async () => {
    const stream = streamOf(["%PDF-1.4"]);
    expect(
      await fetchLinkPreview(URL_, respond(stream.body, { headers: { "content-type": "application/pdf" } }))
    ).toBeNull();
    expect(stream.read()).toBe(0);
    expect(stream.onCancel).toHaveBeenCalled();
  });

  it("returns null for HTTP errors, empty bodies and network failures", async () => {
    expect(await fetchLinkPreview(URL_, respond("<title>Error</title>", { status: 404 }))).toBeNull();
    expect(await fetchLinkPreview(URL_, respond(null))).toBeNull();
    const failing = vi.fn().mockRejectedValue(new Error("network")) as unknown as typeof fetch;
    expect(await fetchLinkPreview(URL_, failing)).toBeNull();
  });

  it("uses the global fetch by default", async () => {
    vi.stubGlobal("fetch", respond("<title>Global</title>"));
    expect(await fetchLinkPreview(URL_)).toMatchObject({ title: "Global" });
  });
});
