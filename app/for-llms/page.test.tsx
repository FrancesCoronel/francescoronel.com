import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  getAllBlogPosts,
  getExperiences,
  getOrganizations,
  getOrganizationsByActivity,
  getSkills,
} from "@/lib/content";
import ForLlmsPage, { metadata } from "./page";

vi.mock("@/lib/content", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/content")>();
  return { ...actual, getOrganizationsByActivity: vi.fn(actual.getOrganizationsByActivity) };
});

afterEach(() => {
  vi.mocked(getOrganizationsByActivity).mockReset();
});

describe("app/for-llms/page", () => {
  it("exports metadata for the LLM page", () => {
    expect(metadata.title).toBe("For LLMs: About Frances Coronel");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/for-llms");
  });

  it("lists experiences and marks current roles", () => {
    const html = renderToStaticMarkup(<ForLlmsPage />);
    const experiences = getExperiences();
    const current = experiences.filter((e) => !e.endDate);
    expect(html.match(/ \(Current\)/g)).toHaveLength(current.length);
    expect(html).toContain(`<strong>${experiences[0].title}</strong> at ${experiences[0].company}`);
  });

  it("tells agents how to book a coaching call", () => {
    const html = renderToStaticMarkup(<ForLlmsPage />);
    expect(html).toContain('href="https://cal.com/francescoronel/mentoring-hour.md"');
    expect(html).toContain('href="https://cal.com/francescoronel/llms.txt"');
    expect(html).toContain("Payment is collected on the booking page");
  });

  it("lists the grouped skills and leaves uncategorized ones out", () => {
    const html = renderToStaticMarkup(<ForLlmsPage />);
    const ai = getSkills().filter((s) => s.category === "ai-engineering").map((s) => s.name.replace(/&/g, "&amp;"));
    expect(html).toContain(`<strong>AI Engineering:</strong> ${ai.join(", ")}</li>`);
    const section = html.slice(html.indexOf("<h2>Skills</h2>"), html.indexOf("<h2>Associated Organizations</h2>"));
    const listed = [...section.matchAll(/<\/strong> ([^<]*)<\/li>/g)].flatMap((m) => m[1].split(", "));
    for (const skill of getSkills().filter((s) => !s.category)) {
      expect(listed).not.toContain(skill.name.replace(/&/g, "&amp;"));
    }
  });

  it("lists every organization, most active first, with its page and description", () => {
    const html = renderToStaticMarkup(<ForLlmsPage />);
    const orgs = getOrganizations();
    for (const org of orgs) {
      expect(html).toContain(`href="https://francescoronel.com/organizations/${org.slug}"`);
    }
    const plain = orgs.find((o) => o.description && !/[&'"<>]/.test(o.description + o.name))!;
    expect(html).toContain(`${plain.name}</a>: ${plain.description}`);
    expect(html.indexOf("/organizations/slack\"")).toBeLessThan(html.indexOf("/organizations/ghent-school\""));
    expect(html).toContain('href="https://francescoronel.com/organizations.json"');
  });

  it("lists an organization with no description by name only", () => {
    vi.mocked(getOrganizationsByActivity).mockReturnValue([
      { name: "Only Org", slug: "only-org", logo: "", url: "", type: "community", description: "" },
    ]);
    const html = renderToStaticMarkup(<ForLlmsPage />);
    expect(html).toContain('<li><a href="https://francescoronel.com/organizations/only-org">Only Org</a></li>');
  });

  it("links the 20 most recent posts and the full archive", () => {
    const html = renderToStaticMarkup(<ForLlmsPage />);
    const posts = getAllBlogPosts();
    const first = posts[0];
    expect(html).toContain(`href="https://francescoronel.com/posts/${encodeURIComponent(first.slug)}"`);
    expect(html).not.toContain(`/posts/${encodeURIComponent(posts[20].slug)}"`);
    expect(html).toContain(`View all ${posts.length}+ posts`);
  });

  it("renders social links from the site config", () => {
    const html = renderToStaticMarkup(<ForLlmsPage />);
    expect(html).toContain('href="https://github.com/FrancesCoronel"');
    expect(html).toContain('href="https://linkedin.com/in/francescoronel"');
    expect(html).toContain('href="https://twitter.com/FrancesCoronel"');
    expect(html).toContain('href="https://francescoronel.com/llms.txt"');
  });
});
