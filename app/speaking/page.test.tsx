import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getBlogPostsByCategory, getOrganizations, getTestimonials } from "@/lib/content";
import type { Organization, Testimonial } from "@/lib/types";
import { EVENT_FORMAT_NOTE, pastJudging, speakingOffers } from "@/lib/speaking";
import SpeakingPage, { metadata } from "./page";

vi.mock("@/lib/content", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/content")>();
  return {
    ...actual,
    getOrganizations: vi.fn(actual.getOrganizations),
    getTestimonials: vi.fn(actual.getTestimonials),
  };
});

afterEach(() => {
  vi.mocked(getOrganizations).mockReset();
  vi.mocked(getTestimonials).mockReset();
});

const testimonial = (slug: string, quote: string): Testimonial => ({
  name: slug,
  slug,
  role: "Engineer",
  organization: "",
  quote,
  topics: ["teamwork"],
  image: "",
  featured: false,
});

describe("app/speaking/page", () => {
  it("exports metadata for the speaking page", () => {
    expect(metadata.title).toBe("Speaking");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/speaking");
  });

  it("links featured talks to their blog posts, with topics", () => {
    const html = renderToStaticMarkup(<SpeakingPage />);
    expect(html).toContain("Featured Talks 🎤");
    expect(html).toContain('href="/posts/speaking-at-dreamforce-exploring-ai-agents-in-slack"');
    expect(html).toContain("Exploring AI Agents in Slack");
    expect(html).toContain(">Future of Work</span>");
  });

  it("links a talk without a post to the organization's website", () => {
    const stanford = getOrganizations().find((o) => o.slug === "stanford-university")!;
    const html = renderToStaticMarkup(<SpeakingPage />);
    expect(html).toContain(`href="${stanford.url}"`);
  });

  it("matches orgs by name when the slug differs and falls back to the org page", () => {
    const dreamforce: Organization = {
      name: "Dreamforce",
      slug: "dreamforce-conf",
      logo: "/images/organizations/dreamforce.png",
      url: "https://dreamforce.example",
      type: "conference",
      description: "",
    };
    vi.mocked(getOrganizations).mockReturnValue([dreamforce]);
    const html = renderToStaticMarkup(<SpeakingPage />);
    // Matched by name: logo is used
    expect(html).toContain("dreamforce.png");
    // Stanford has no org entry and no post, so it links to the internal org page
    expect(html).toContain('href="/organizations/stanford-university"');
  });

  it("lists past speaking events with a count", () => {
    const count = getBlogPostsByCategory("speaking").length;
    const html = renderToStaticMarkup(<SpeakingPage />);
    expect(html).toContain(`Past Events 📅 <span class="text-base font-normal text-navy-600 dark:text-white/60 sm:text-lg">(${count})</span>`);
  });

  it("leads with an invite section of offer cards, the featured talk first", () => {
    const html = renderToStaticMarkup(<SpeakingPage />);
    expect(html).toContain('href="#invite"');
    expect(html).toContain('id="invite"');
    expect(html).toContain("Invite Me to Speak, Teach or Join a Panel");
    const titles = speakingOffers.map((o) => html.indexOf(o.title.replace(/'/g, "&#x27;")));
    expect(titles.every((i) => i > 0)).toBe(true);
    expect(titles[0]).toBe(Math.min(...titles));
    expect(html).toContain("GitHub Universe 2026");
    expect(html).toContain("Play video: How a personal AI productivity hack");
    expect(html).not.toContain("Easiest yes");
    expect(html).toContain(EVENT_FORMAT_NOTE);
  });

  it("backs it up with stats and logos, and keeps past judging with the highlights", () => {
    const html = renderToStaticMarkup(<SpeakingPage />);
    expect(html).toContain("Why Organizers Say Yes");
    expect(html).toContain('href="/organizations/github"');
    const orgs = new Set(getBlogPostsByCategory("speaking").flatMap((p) => p.organizations)).size;
    expect(html).toContain(`${orgs >= 100 ? Math.floor(orgs / 100) * 100 : Math.floor(orgs / 10) * 10}+`);
    const highlights = html.indexOf("Featured Talks");
    expect(html.indexOf("Past judging")).toBeGreaterThan(highlights);
    for (const role of pastJudging) {
      expect(html.indexOf(`href="/posts/${role.postSlug}"`)).toBeGreaterThan(highlights);
    }
  });

  it("shows the hand-picked testimonials and skips any that are missing", () => {
    vi.mocked(getTestimonials).mockReturnValue([
      testimonial("esteban-ordonez", "Great teacher"),
      testimonial("someone-else", "Nice person"),
      testimonial("jeunee-simon", "Powerhouse"),
    ]);
    const html = renderToStaticMarkup(<SpeakingPage />);
    expect(html).toContain('href="/testimonials/esteban-ordonez"');
    expect(html).toContain('href="/testimonials/jeunee-simon"');
    expect(html).not.toContain('href="/testimonials/someone-else"');
  });

  it("puts a speaker kit next to the invite form with a headshot, bio and downloads", () => {
    const html = renderToStaticMarkup(<SpeakingPage />);
    expect(html).toContain('id="speaker-kit"');
    expect(html).toContain("Speaker Kit 📎");
    expect(html).toContain("frances-coronel-headshot.jpg");
    expect(html).toContain('download="frances-coronel-headshot.jpg"');
    expect(html).toContain('href="/speaker-kit.txt"');
    expect(html.indexOf('id="invite-form"')).toBeLessThan(html.indexOf('id="speaker-kit"'));
  });
});
