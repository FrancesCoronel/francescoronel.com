import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getBlogPost, getBlogPostsByCategory, getPostSlugs, getProjects } from "@/lib/content";
import { getMultipleRepoStars } from "@/lib/github";
import type { Project } from "@/lib/types";
import WorkPage, { metadata } from "./page";
import { CASE_STUDY_SLUGS, WORK_AI_PROJECTS } from "./work-content";

vi.mock("@/lib/github", () => ({
  getMultipleRepoStars: vi.fn(async () => ({})),
}));

vi.mock("@/lib/content", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/content")>();
  return { ...actual, getProjects: vi.fn(actual.getProjects), getBlogPost: vi.fn(actual.getBlogPost) };
});

afterEach(() => {
  vi.mocked(getProjects).mockReset();
  vi.mocked(getBlogPost).mockReset();
  vi.mocked(getMultipleRepoStars).mockReset();
});

const project = (overrides: Partial<Project>): Project => ({
  title: "Project",
  slug: "project",
  tagline: "A project",
  description: "",
  highlights: [],
  skills: [],
  logo: "",
  url: "",
  startDate: "2020-01-01",
  endDate: null,
  category: "side-project",
  ...overrides,
});

describe("app/work/page", () => {
  it("exports metadata for the work page", () => {
    expect(metadata.title).toBe("Work");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/work");
  });

  it("requests stars for every project with a GitHub repo", async () => {
    vi.mocked(getMultipleRepoStars).mockResolvedValue({});
    await WorkPage();
    const withRepo = getProjects().filter((p) => p.github);
    const [repos] = vi.mocked(getMultipleRepoStars).mock.calls[0];
    expect(Object.keys(repos)).toHaveLength(withRepo.length);
    expect(repos["latina-dev"]).toBe("Latina-Dev/latina-dev");
  });

  it("renders featured projects and portfolio posts without a stars bar when nothing is tracked", async () => {
    vi.mocked(getMultipleRepoStars).mockResolvedValue({ "latina-dev": null });
    const html = renderToStaticMarkup(await WorkPage());
    expect(html).toContain("Work 🛠️");
    for (const slug of ["latina-dev", "apprenticeships-me", "francescoronel-com"]) {
      expect(html).toContain(`href="/posts/${slug}"`);
    }
    expect(html).not.toContain("total GitHub stars");
    expect(html).not.toContain(" stars</div>");
    // Published case studies show in their own section, so the list leaves them out
    const listed = getBlogPostsByCategory("portfolio").filter((p) => !CASE_STUDY_SLUGS.includes(p.slug));
    expect(html).toContain(`(${listed.length})`);
  });

  it("totals stars across repos and shows per-project counts", async () => {
    vi.mocked(getMultipleRepoStars).mockResolvedValue({
      "latina-dev": 1200,
      "francescoronel-com": 34,
      "apprenticeships-me": null,
    });
    const html = renderToStaticMarkup(await WorkPage());
    expect(html).toContain('<span class="font-semibold text-navy-700 dark:text-white/80">1,234</span>total GitHub stars');
    expect(html).toContain('<span class="font-semibold text-navy-700 dark:text-white/80">2</span>repos tracked');
    expect(html).toContain("</svg>1,200 stars</div>");
    expect(html).toContain("</svg>34 stars</div>");
  });

  it("renders logo, placeholder, status and category variants for featured projects", async () => {
    vi.mocked(getMultipleRepoStars).mockResolvedValue({});
    vi.mocked(getProjects).mockReturnValue([
      project({ slug: "latina-dev", title: "Latina Dev", logo: "/images/p/latina.png", category: "open-source", status: "active" }),
      project({ slug: "francescoronel-com", title: "francescoronel.com", category: "mystery" as Project["category"], status: "archived" }),
      project({ slug: "not-featured", title: "Not Featured" }),
    ]);
    const html = renderToStaticMarkup(await WorkPage());
    expect(html).toContain('alt="Latina Dev"');
    expect(html).toContain('dark:bg-navy-700">🛠️</div>');
    expect(html).toContain(">Open Source</span>");
    expect(html).toMatch(/bg-horchata-100[^"]*">mystery<\/span>/);
    expect(html.match(/>Active<\/span>/g)).toHaveLength(1);
    expect(html).not.toContain("Not Featured");
  });

  it("leads with AI projects, before the day-job AI work and open source", async () => {
    vi.mocked(getMultipleRepoStars).mockResolvedValue({});
    const html = renderToStaticMarkup(await WorkPage());
    expect(WORK_AI_PROJECTS.map((p) => p.title)).toEqual(["Madrina", "Splitwise MCP", "Latina Dev MCP", "My Claude Code setup"]);
    for (const item of WORK_AI_PROJECTS) expect(html).toContain(`href="${item.href}"`);
    const ai = html.indexOf('id="ai-projects-heading"');
    expect(ai).toBeGreaterThan(-1);
    expect(ai).toBeLessThan(html.indexOf('id="ai-work-heading"'));
    expect(html.indexOf('id="ai-work-heading"')).toBeLessThan(html.indexOf("Featured Projects ⭐"));
  });

  it("links AI projects only to pages that exist", () => {
    const posts = new Set(getPostSlugs().map((s) => `/posts/${s}`));
    for (const { href } of WORK_AI_PROJECTS) {
      if (href.startsWith("https://")) continue;
      if (href === "/uses#claude-code") continue;
      expect(posts.has(href)).toBe(true);
    }
  });

  it("hides the case studies until one is published, then shows it first and not again in the portfolio list", async () => {
    vi.mocked(getMultipleRepoStars).mockResolvedValue({});
    vi.mocked(getBlogPost).mockReturnValue(null);
    let html = renderToStaticMarkup(await WorkPage());
    expect(html).not.toContain('id="case-studies-heading"');

    const [slug] = CASE_STUDY_SLUGS;
    const portfolio = getBlogPostsByCategory("portfolio")[0];
    vi.mocked(getBlogPost).mockImplementation((s) =>
      s === slug ? { ...portfolio, postType: "post", slug, title: "Pipeline case study" } : null,
    );
    html = renderToStaticMarkup(await WorkPage());
    const caseStudies = html.indexOf('id="case-studies-heading"');
    expect(caseStudies).toBeGreaterThan(-1);
    expect(caseStudies).toBeLessThan(html.indexOf('id="ai-projects-heading"'));
    expect(html).toContain(`href="/posts/${slug}"`);
    expect(html.match(/Pipeline case study/g)?.length).toBeGreaterThan(0);
  });
});
