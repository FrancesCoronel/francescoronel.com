import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import HomePage, { metadata } from "./page";
import * as content from "@/lib/content";
import { YEARS_OF_EXPERIENCE } from "@/lib/metadata";
import type { WorkExperience } from "@/lib/types";

vi.mock("@/lib/content", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/content")>();
  return {
    ...actual,
    getAllBlogPosts: vi.fn(actual.getAllBlogPosts),
    getBlogPostsByCategory: vi.fn(actual.getBlogPostsByCategory),
    getExperiences: vi.fn(actual.getExperiences),
    getAwards: vi.fn(actual.getAwards),
    getTestimonials: vi.fn(actual.getTestimonials),
  };
});

afterEach(() => {
  vi.resetAllMocks();
});

const render = async () => renderToStaticMarkup(await HomePage());

const experience = (title: string, company: string, extra: Partial<WorkExperience> = {}): WorkExperience => ({
  title,
  slug: title.toLowerCase().replace(/\s+/g, "-"),
  company,
  companyLogo: "",
  companyUrl: "",
  location: "",
  startDate: "2020-01-01",
  endDate: null,
  description: "",
  highlights: [],
  skills: [],
  ...extra,
});

describe("app/page (home)", () => {
  it("exports profile metadata for the home page", () => {
    expect(metadata.openGraph).toEqual(expect.objectContaining({ type: "profile" }));
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/");
  });

  it("renders every section from real content", async () => {
    const html = await render();
    expect(html).toContain("AI is fertilizer. I help teams learn to prune. 🌳");
    expect(html).toContain('href="/posts/ai-is-fertilizer-learn-to-prune"');
    expect(html).toContain('href="/essays"');
    expect(html).toContain("Experience 💼");
    expect(html).toContain("Building With AI Agents 🤖");
    expect(html).not.toContain("Degrees 🎓");
    expect(html).toContain("Featured Projects ⭐");
    expect(html).toContain('href="/posts/how-slack-rebuilt-notifications"');
    expect(html).toContain('href="/posts/latina-dev"');
    expect(html).toContain(`${YEARS_OF_EXPERIENCE}+`);
  });

  it("filters out non-core roles and links experience to known organizations", async () => {
    vi.mocked(content.getExperiences).mockReturnValue([
      experience("Mentor", "Slack"),
      experience("Managing Partner", "Slack"),
      experience("Ambassador", "Slack"),
      experience("Instructor", "Slack"),
      experience("Curriculum Developer", "Slack"),
      experience("Engineer", "Slack", { companyLogo: "/slack.png" }),
      experience("Builder", "Nowhere Inc"),
    ]);
    const html = await render();
    expect(html).toContain("Engineer");
    expect(html).toContain("Builder");
    expect(html).not.toContain("Managing Partner");
    expect(html).not.toContain("Curriculum Developer");
    expect(html).toContain('href="/organizations/slack"');
    expect(html).toContain('href="/experience/engineer"');
    expect(html).toContain('href="/experience/builder"');
  });

  it("hides empty sections and rounds small stat counts down to tens and thousands", async () => {
    const posts = content.getAllBlogPosts();
    vi.mocked(content.getAllBlogPosts).mockReturnValue([]);
    vi.mocked(content.getExperiences).mockReturnValue([]);
    vi.mocked(content.getBlogPostsByCategory).mockReturnValue(posts.slice(0, 15));
    vi.mocked(content.getAwards).mockReturnValue(Array(1500).fill(content.getAwards()[0]));
    vi.mocked(content.getTestimonials).mockReturnValue([]);
    const html = await render();
    expect(html).not.toContain("AI is fertilizer. I help teams learn to prune.");
    expect(html).not.toContain("View all positions");
    expect(html).toContain("Impact at a Glance 📊");
    expect(html).toMatch(/>0\+<\/p><p[^>]*>Blog posts/);
    expect(html).toMatch(/>10\+<\/p><p[^>]*>Speaking events/);
    expect(html).toMatch(/>1000\+<\/p><p[^>]*>Awards &amp; recognition/);
  });
});
