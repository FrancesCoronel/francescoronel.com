import { describe, expect, it } from "vitest";
import {
  getAllPosts,
  getCategories,
  getEducation,
  getExperiences,
  getOrganizations,
  getTags,
} from "@/lib/content";
import { getAllTalks } from "@/lib/talks";
import sitemap from "./sitemap";

const base = "https://francescoronel.com";

describe("sitemap", () => {
  const entries = sitemap();
  const byUrl = new Map(entries.map((e) => [e.url, e]));

  it("leaves out noindex pages", () => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).not.toContain(`${base}/testimonials`);
  });

  it("lists static pages with the home page at top priority", () => {
    expect(entries[0]).toMatchObject({ url: base, priority: 1.0, changeFrequency: "weekly" });
    expect(byUrl.get(`${base}/about`)).toMatchObject({ priority: 0.8, changeFrequency: "weekly" });
    expect(byUrl.has(`${base}/now`)).toBe(true);
    expect(byUrl.has(`${base}/ideas`)).toBe(true);
    for (const path of ["/categories", "/tags", "/design-system"]) {
      expect(byUrl.has(`${base}${path}`)).toBe(true);
    }
    expect(byUrl.has(`${base}/mentoring/sessions`)).toBe(false);
  });

  it("dates static pages by their newest post, never by the build time", () => {
    const newest = Math.max(...getAllPosts().map((p) => new Date(p.updated ?? p.date).getTime()));
    expect(byUrl.get(base)?.lastModified).toEqual(new Date(newest));
    expect(byUrl.get(`${base}/posts`)?.lastModified).toEqual(new Date(newest));
    expect(byUrl.get(`${base}/about`)).not.toHaveProperty("lastModified");
  });

  it("lists every post, ranking projects above blog posts", () => {
    const posts = getAllPosts();
    const post = posts.find((p) => p.postType === "post")!;
    const project = posts.find((p) => p.postType === "project")!;
    expect(byUrl.get(`${base}/posts/${post.slug}`)).toEqual({
      url: `${base}/posts/${post.slug}`,
      lastModified: new Date(post.date),
      changeFrequency: "monthly",
      priority: 0.6,
    });
    expect(byUrl.get(`${base}/posts/${project.slug}`)).toMatchObject({ priority: 0.7 });
  });

  it("lists the slides index and every talk deck", () => {
    expect(byUrl.has(`${base}/talks`)).toBe(true);
    for (const talk of getAllTalks()) {
      expect(byUrl.get(`${base}/talks/${talk.slug}`)).toMatchObject({ priority: 0.6, changeFrequency: "yearly" });
    }
  });

  it("lists taxonomy, experience, education and organization pages", () => {
    const expected = [
      ...getCategories().filter((c) => c.count! > 0).map((c) => [`${base}/categories/${c.slug}`, 0.5]),
      ...getTags().filter((t) => t.count! > 0).map((t) => [`${base}/tags/${t.slug}`, 0.4]),
      ...getExperiences().map((e) => [`${base}/experience/${e.slug}`, 0.5]),
      ...getEducation().map((e) => [`${base}/education/${e.slug}`, 0.5]),
      ...getOrganizations().map((o) => [`${base}/organizations/${o.slug}`, 0.5]),
    ];
    for (const [url, priority] of expected) {
      expect(byUrl.get(url as string)?.priority).toBe(priority);
    }
    expect(entries).toHaveLength(19 + getAllPosts().length + getAllTalks().length + expected.length);
  });

  it("leaves out pages that redirect or would be empty", () => {
    expect(entries.some((e) => e.url.includes("/awards/"))).toBe(false);
    expect(byUrl.has(`${base}/categories/uncategorized`)).toBe(false);
    expect(entries.some((e) => /-f0-9f-/.test(e.url))).toBe(false);
  });
});
