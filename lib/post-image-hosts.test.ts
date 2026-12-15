import { describe, expect, it } from "vitest";
import { getPost, getPostSlugs } from "./content";

// Old platforms this site used to live on, plus the generic CDNs their
// exports pointed at. Images there disappear when the account or plan ends
// (Webflow's ended December 2026), so posts must use Vercel Blob or
// public/images/ instead (see "Image Hosting" in AGENTS.md).
const LEGACY_IMAGE_HOSTS: { name: string; pattern: RegExp }[] = [
  { name: "Webflow", pattern: /(^|\.)(webflow\.com|website-files\.com|webflow\.io)$/i },
  { name: "WordPress", pattern: /(^|\.)(wordpress\.com|wp\.com|wpcomstaging\.com)$/i },
  { name: "Imgur", pattern: /(^|\.)imgur\.com$/i },
  { name: "Amazon S3", pattern: /(^|\.)amazonaws\.com$/i },
  { name: "CloudFront", pattern: /(^|\.)cloudfront\.net$/i },
  { name: "Squarespace", pattern: /(^|\.)squarespace(-cdn)?\.com$/i },
  { name: "imgix", pattern: /(^|\.)imgix\.net$/i },
  { name: "the deleted Blob store", pattern: /^ktebrbhzg9wasky1\.public\.blob\.vercel-storage\.com$/i },
];

/** The host an image URL is served from, or null for local and relative paths. */
function hostOf(url: string): string | null {
  try {
    return new URL(url.startsWith("//") ? `https:${url}` : url).hostname;
  } catch {
    return null;
  }
}

function legacyHostName(url: string): string | null {
  const host = hostOf(url);
  if (!host) return null;
  // Self-hosted WordPress uploads, whatever the domain
  if (/\/wp-content\/uploads\//i.test(url)) return "WordPress";
  return LEGACY_IMAGE_HOSTS.find(({ pattern }) => pattern.test(host))?.name ?? null;
}

/** Image URLs a post body shows: Markdown images and <img> tags, outside code. */
function bodyImageUrls(body: string): string[] {
  const prose = body.replace(/^(```|~~~)[\s\S]*?^\1/gm, "").replace(/`[^`\n]*`/g, "");
  const urls: string[] = [];
  for (const m of prose.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)) urls.push(m[1]);
  for (const m of prose.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)) urls.push(m[1]);
  return urls;
}

describe("legacyHostName", () => {
  it("flags images on old platforms and their CDNs", () => {
    expect(legacyHostName("https://cdn.prod.website-files.com/63b0/a.png")).toBe("Webflow");
    expect(legacyHostName("https://uploads-ssl.webflow.com/63b0/a.png")).toBe("Webflow");
    expect(legacyHostName("https://i0.wp.com/example.com/a.jpg")).toBe("WordPress");
    expect(legacyHostName("https://fvc.files.wordpress.com/2015/a.jpg")).toBe("WordPress");
    expect(legacyHostName("https://example.org/wp-content/uploads/2015/a.jpg")).toBe("WordPress");
    expect(legacyHostName("https://i.imgur.com/abc.png")).toBe("Imgur");
    expect(legacyHostName("https://bucket.s3.amazonaws.com/a.png")).toBe("Amazon S3");
    expect(legacyHostName("https://d1.cloudfront.net/a.png")).toBe("CloudFront");
    expect(legacyHostName("https://static1.squarespace.com/static/a")).toBe("Squarespace");
    expect(legacyHostName("https://example.imgix.net/a.png")).toBe("imgix");
  });

  it("allows the current Blob store, local images and other hosts", () => {
    expect(legacyHostName("https://gzqhczl3ehdy3foa.public.blob.vercel-storage.com/blog/a.png")).toBeNull();
    expect(legacyHostName("/images/blog/a.jpg")).toBeNull();
    expect(legacyHostName("https://notwebflow.com.example.org/a.png")).toBeNull();
  });
});

describe("bodyImageUrls", () => {
  it("finds Markdown images and <img> tags but skips code", () => {
    const body = [
      "![a](https://i.imgur.com/a.png) and <img src='/images/b.png' alt='' />",
      "`![c](https://i.imgur.com/c.png)`",
      "```html",
      '<img src="https://i.imgur.com/d.png">',
      "```",
    ].join("\n");
    expect(bodyImageUrls(body)).toEqual(["https://i.imgur.com/a.png", "/images/b.png"]);
  });
});

describe("post images", () => {
  it("never come from a legacy host", () => {
    const problems: string[] = [];
    for (const slug of getPostSlugs()) {
      const post = getPost(slug);
      if (!post) continue;
      const urls = [post.featuredImage, ...bodyImageUrls(post.content)].filter(Boolean);
      for (const url of urls) {
        const host = legacyHostName(url);
        if (host) problems.push(`${slug}: ${host} image ${url}`);
      }
    }
    // Move each one to Vercel Blob or public/images/ (see Image Hosting in AGENTS.md)
    expect(problems).toEqual([]);
  });
});
