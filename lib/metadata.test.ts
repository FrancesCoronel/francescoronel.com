import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildMetadata, HEADSHOT, siteConfig, YEARS_OF_EXPERIENCE } from "./metadata";

describe("siteConfig", () => {
  it("computes years of experience from 2017", () => {
    expect(YEARS_OF_EXPERIENCE).toBe(new Date().getFullYear() - 2017);
  });

  it("points the site-wide headshot at a file that exists", () => {
    expect(existsSync(path.join(process.cwd(), "public", HEADSHOT.src))).toBe(true);
  });

  it("ships share cards at the size the metadata declares", () => {
    for (const name of ["home", "mentoring"]) {
      const buf = readFileSync(path.join(process.cwd(), "public/images/og", `${name}.jpg`));
      // JPEG SOF0 marker holds height then width
      const sof = buf.indexOf(Buffer.from([0xff, 0xc0]));
      expect([buf.readUInt16BE(sof + 7), buf.readUInt16BE(sof + 5)]).toEqual([1200, 630]);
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
    const image = { url: "https://example.com/og.png", width: 1200, height: 630, alt: "My Post" };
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
