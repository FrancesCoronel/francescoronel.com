import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildMetadata, HEADSHOT, pageOgImage, siteConfig, YEARS_OF_EXPERIENCE } from "./metadata";

describe("siteConfig", () => {
  it("computes years of experience from 2017", () => {
    expect(YEARS_OF_EXPERIENCE).toBe(new Date().getFullYear() - 2017);
  });

  it("points the site-wide headshot at a file that exists", () => {
    expect(existsSync(path.join(process.cwd(), "public", HEADSHOT.src))).toBe(true);
  });

  it("ships every page share image at the 1200x630 pageOgImage() declares", () => {
    const dir = path.join(process.cwd(), "public/images/og");
    const files = readdirSync(dir);
    expect(files.length).toBeGreaterThan(0);
    for (const name of files) {
      expect(name).toMatch(/\.jpg$/);
      const buf = readFileSync(path.join(dir, name));
      // JPEG SOF marker holds height then width;
      // progressive JPEGs use SOF2 instead
      const sof = [0xc0, 0xc2]
        .map((m) => buf.indexOf(Buffer.from([0xff, m])))
        .filter((i) => i >= 0)
        .sort((a, b) => a - b)[0];
      expect([buf.readUInt16BE(sof + 7), buf.readUInt16BE(sof + 5)], name).toEqual([1200, 630]);
    }
  });
});

describe("buildMetadata", () => {
  it("returns site defaults when called without options", () => {
    const meta = buildMetadata();
    expect(meta.metadataBase).toEqual(new URL("https://francescoronel.com"));
    expect(meta.title).toEqual({ default: "Frances Coronel", template: "%s | Frances Coronel" });
    expect(meta.description).toBe(siteConfig.description);
    expect(meta.alternates).toEqual({ types: { "application/rss+xml": "/feed" } });
    expect(meta.openGraph).toEqual({
      type: "website",
      locale: "en_US",
      url: "https://francescoronel.com",
      siteName: "Frances Coronel",
      title: "Frances Coronel",
      description: siteConfig.description,
      images: [
        {
          url: "https://francescoronel.com/images/og/home.jpg",
          width: 1200,
          height: 630,
          alt: "Frances Coronel",
        },
      ],
    });
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      creator: "@FrancesCoronel",
      title: "Frances Coronel",
    });
    expect(meta.robots).toEqual({ index: true, follow: true });
  });

  it("uses page-specific values when provided", () => {
    const meta = buildMetadata({
      title: "My Post",
      description: "About my post",
      path: "/posts/my-post",
      ogImage: "https://example.com/og.png",
      ogType: "article",
      publishedTime: "2024-01-01",
      robots: { index: false, follow: false },
    });
    // A bare URL's size is unknown, so no width/height is declared for it
    const image = { url: "https://example.com/og.png", alt: "My Post" };
    expect(meta.title).toBe("My Post");
    expect(meta.description).toBe("About my post");
    expect(meta.alternates).toEqual({
      canonical: "https://francescoronel.com/posts/my-post",
      types: { "application/rss+xml": "/feed" },
    });
    expect(meta.openGraph).toEqual({
      type: "article",
      locale: "en_US",
      url: "https://francescoronel.com/posts/my-post",
      siteName: "Frances Coronel",
      title: "My Post",
      description: "About my post",
      images: [image],
      publishedTime: "2024-01-01",
    });
    expect(meta.twitter).toMatchObject({ title: "My Post", description: "About my post", images: [image] });
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  it("adds modifiedTime to article metadata when given", () => {
    const meta = buildMetadata({ path: "/posts/p", ogType: "article", publishedTime: "2024-01-01", modifiedTime: "2024-06-01" });
    expect(meta.openGraph).toMatchObject({ publishedTime: "2024-01-01", modifiedTime: "2024-06-01" });
  });

  it("declares 1200x630 for pageOgImage() files", () => {
    const meta = buildMetadata({ title: "About", ogImage: pageOgImage("/images/og/about.jpg") });
    const image = { url: "/images/og/about.jpg", width: 1200, height: 630, alt: "About" };
    expect(meta.openGraph?.images).toEqual([image]);
    expect(meta.twitter).toMatchObject({ images: [image] });
  });

  it("leaves images out with ogImage: false so an opengraph-image file supplies them", () => {
    const meta = buildMetadata({ title: "Post", ogImage: false });
    expect(meta.openGraph).not.toHaveProperty("images");
    expect(meta.twitter).not.toHaveProperty("images");
  });

  it("advertises a Markdown twin as a text/markdown alternate", () => {
    const meta = buildMetadata({ title: "My Post", path: "/posts/my-post", markdownPath: "/posts/my-post.md" });
    expect(meta.alternates).toEqual({
      canonical: "https://francescoronel.com/posts/my-post",
      types: {
        "application/rss+xml": "/feed",
        "text/markdown": "https://francescoronel.com/posts/my-post.md",
      },
    });
  });
});
