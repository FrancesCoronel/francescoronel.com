// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { getAllPosts } from "@/lib/content";
import { siteConfig } from "@/lib/metadata";
import { GET } from "./route";

const SITE = "https://francescoronel.com";

/** Each <item>...</item> block of the feed, in order. */
function itemsOf(xml: string): string[] {
  return xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
}

describe("GET /feed", () => {
  it("returns an RSS document with cache headers", async () => {
    const res = await GET();
    expect(res.headers.get("Content-Type")).toBe("application/xml; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("s-maxage=3600, stale-while-revalidate");

    const xml = await res.text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('xmlns:content="http://purl.org/rss/1.0/modules/content/"');
    expect(xml).toContain(`<title><![CDATA[${siteConfig.title}]]></title>`);
    expect(xml).toContain(`<link>${SITE}</link>`);
    expect(xml).toContain(`<atom:link href="${SITE}/feed" rel="self" type="application/rss+xml"/>`);
  });

  it("includes the 50 most recent posts with escaped links", async () => {
    const xml = await (await GET()).text();
    const posts = getAllPosts();
    expect(itemsOf(xml)).toHaveLength(Math.min(50, posts.length));

    const first = posts[0];
    const link = `${SITE}/posts/${encodeURIComponent(first.slug)}`;
    expect(xml).toContain(`<title><![CDATA[${first.title}]]></title>`);
    expect(xml).toContain(`<link>${link}</link>`);
    expect(xml).toContain(`<guid isPermaLink="true">${link}</guid>`);
    expect(xml).toContain(`<pubDate>${new Date(first.date).toUTCString()}</pubDate>`);
    expect(xml).toContain(`<description><![CDATA[${first.excerpt}]]></description>`);
  });

  it("carries the full post body with absolute image URLs", async () => {
    const xml = await (await GET()).text();
    const items = itemsOf(xml);
    const posts = getAllPosts().slice(0, 50);

    posts.forEach((post, i) => {
      const encoded = items[i].match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/)?.[1];
      expect(encoded, post.slug).toBeDefined();
      // Every src and href is a full URL feed readers can load.
      for (const [, url] of encoded!.matchAll(/(?:src|href)="([^"]*)"/g)) {
        expect(url, `${post.slug}: ${url}`).toMatch(/^(https?:|mailto:|tel:)/);
      }
      if (post.featuredImage) {
        const image = post.featuredImage.startsWith("/") ? SITE + post.featuredImage : post.featuredImage;
        expect(items[i]).toContain(`<media:content url="${image.replace(/&/g, "&amp;")}" medium="image"/>`);
      }
    });

    // A post with a real body carries more than its excerpt.
    const article = posts.findIndex((p) => p.content.length > 2000);
    expect(items[article].length).toBeGreaterThan(posts[article].content.length / 2);
  });

  it("is well-formed XML", async () => {
    const xml = await (await GET()).text();
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    expect(doc.getElementsByTagName("item")).toHaveLength(Math.min(50, getAllPosts().length));
  });
});
