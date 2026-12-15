/**
 * What search engines and AI agents read: the sitemap, llms.txt and JSON-LD.
 *
 * - Every sitemap URL opens (200, no redirect), isn't noindex, and any JSON-LD
 *   on it parses and names a schema.org type.
 * - Every site link in llms.txt opens. lychee checks its external links
 *   (check-broken-links.yml).
 * - The home page, a post and an organization page carry the structured
 *   data Google needs for Person, WebSite, BlogPosting, BreadcrumbList and
 *   Organization results.
 * - Images the pages reference from the site itself load. Remote images are
 *   checked by scripts/check-images.js.
 */

import { test, expect, type APIRequestContext } from "@playwright/test";

test.skip(({ isMobile }) => isMobile, "no layout involved; once is enough");

const SITE = /^https?:\/\/(www\.)?francescoronel\.com/;

/** Runs fn over items, `limit` at a time. */
async function eachLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: limit }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) await fn(item);
    }),
  );
}

async function sitemapPaths(request: APIRequestContext) {
  const xml = await (await request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, "") || "/");
}

function jsonLd(html: string) {
  return [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
}

test("every sitemap page opens, is indexable, and has valid JSON-LD", async ({ request }) => {
  test.setTimeout(180_000);
  const paths = await sitemapPaths(request);
  expect(paths.length).toBeGreaterThan(100);

  const problems: string[] = [];
  const localImages = new Set<string>();

  await eachLimit(paths, 12, async (path) => {
    const res = await request.get(path, { maxRedirects: 0 });
    if (res.status() !== 200) {
      problems.push(`${path}: HTTP ${res.status()}`);
      return;
    }
    const html = await res.text();
    if (/<meta[^>]+name="robots"[^>]+noindex/i.test(html)) problems.push(`${path}: in the sitemap but noindex`);

    for (const block of jsonLd(html)) {
      try {
        const data = JSON.parse(block);
        for (const item of [data].flat()) {
          if (item["@context"] !== "https://schema.org" || !item["@type"]) {
            problems.push(`${path}: JSON-LD without a schema.org @context and @type`);
          }
        }
      } catch {
        problems.push(`${path}: JSON-LD doesn't parse`);
      }
    }

    for (const [, src] of html.matchAll(/<img[^>]+src="([^"]+)"/g)) {
      const url = src.replaceAll("&amp;", "&");
      const inner = url.startsWith("/_next/image") ? new URL(url, "http://x").searchParams.get("url") : url;
      if (inner?.startsWith("/")) localImages.add(inner);
    }
  });

  await eachLimit([...localImages], 12, async (src) => {
    const res = await request.get(src);
    if (res.status() !== 200) problems.push(`image ${src}: HTTP ${res.status()}`);
  });

  expect(problems, problems.join("\n")).toEqual([]);
});

test("every site link in llms.txt opens", async ({ request }) => {
  const res = await request.get("/llms.txt");
  expect(res.status()).toBe(200);
  const body = await res.text();
  const paths = [...new Set([...body.matchAll(/https?:\/\/(?:www\.)?francescoronel\.com[^\s)\]>"]*/g)].map((m) => m[0].replace(SITE, "") || "/"))];
  expect(paths.length).toBeGreaterThan(5);

  const broken: string[] = [];
  await eachLimit(paths, 8, async (path) => {
    const status = (await request.get(path)).status();
    if (status !== 200) broken.push(`${path}: HTTP ${status}`);
  });
  expect(broken, broken.join("\n")).toEqual([]);
});

type Thing = Record<string, unknown>;

async function structuredData(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text();
  return jsonLd(html).flatMap((block) => [JSON.parse(block)].flat()) as Thing[];
}

const ofType = (items: Thing[], type: string) => items.find((i) => [i["@type"]].flat().includes(type));

test("home page: Person and WebSite", async ({ request }) => {
  const items = await structuredData(request, "/");
  const person = ofType(items, "Person");
  expect(person, "Person").toBeTruthy();
  expect(person).toMatchObject({ name: "Frances Coronel", url: expect.stringMatching(SITE) });
  expect((person!.sameAs as string[]).length).toBeGreaterThan(3);
  expect(ofType(items, "WebSite")).toMatchObject({ name: expect.any(String), url: expect.stringMatching(SITE) });
});

test("post: BlogPosting and BreadcrumbList", async ({ request }) => {
  const items = await structuredData(request, "/posts/i-think-im-becoming-a-cracked-engineer");
  const post = ofType(items, "BlogPosting");
  expect(post, "BlogPosting").toBeTruthy();
  expect(post).toMatchObject({
    headline: expect.any(String),
    datePublished: expect.stringMatching(/^\d{4}-\d{2}-\d{2}/),
    author: expect.objectContaining({ name: "Frances Coronel" }),
    image: expect.anything(),
  });

  const crumbs = ofType(items, "BreadcrumbList");
  expect(crumbs, "BreadcrumbList").toBeTruthy();
  const list = crumbs!.itemListElement as Thing[];
  expect(list.length).toBeGreaterThanOrEqual(2);
  list.forEach((item, i) => expect(item).toMatchObject({ "@type": "ListItem", position: i + 1, name: expect.any(String) }));
});

test("organization page: the organization with a name and link", async ({ request }) => {
  const items = await structuredData(request, "/organizations/slack");
  const org = items.find((i) => i.name === "Slack");
  expect(org, "Slack's structured data").toBeTruthy();
  expect(org).toMatchObject({ "@type": expect.any(String), url: expect.any(String) });
});

test("about page: ProfilePage about the site Person", async ({ request }) => {
  const items = await structuredData(request, "/about");
  const profile = ofType(items, "ProfilePage");
  expect(profile, "ProfilePage").toBeTruthy();
  expect(profile!.mainEntity).toMatchObject({ "@type": "Person", "@id": expect.stringMatching(/#person$/), name: "Frances Coronel" });
});

test("speaking page: talks as Events with a venue and Frances as performer", async ({ request }) => {
  const items = await structuredData(request, "/speaking");
  const events = items.filter((i) => i["@type"] === "Event");
  expect(events.length).toBeGreaterThan(0);
  for (const event of events) {
    expect(event).toMatchObject({
      name: expect.any(String),
      startDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}/),
      location: expect.objectContaining({ address: expect.objectContaining({ streetAddress: expect.any(String) }) }),
      performer: expect.objectContaining({ name: "Frances Coronel" }),
    });
  }
});

test("post: Markdown version at /posts/<slug>.md, advertised on the page", async ({ request }) => {
  const slug = "i-think-im-becoming-a-cracked-engineer";
  const html = await (await request.get(`/posts/${slug}`)).text();
  expect(html).toMatch(new RegExp(`<link rel="alternate" type="text/markdown" href="https://francescoronel\\.com/posts/${slug}\\.md"`));

  const res = await request.get(`/posts/${slug}.md`);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
  const text = await res.text();
  expect(text).toMatch(/^# .+\n\n- Author: Frances Coronel\n- Published: \d{4}-\d{2}-\d{2}/);
  expect(text).toContain(`- Canonical URL: https://francescoronel.com/posts/${slug}`);
  expect(text).not.toMatch(/<\/?[A-Z][\w.]*[\s/>]/);
});
