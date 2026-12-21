import { describe, expect, it } from "vitest";
import { getTestimonials } from "@/lib/content";
import type { Testimonial } from "@/lib/types";
import { TESTIMONIAL_TOPICS, testimonialLogo, testimonialsByTopic, testimonialsNewestFirst } from "./testimonials";

const make = (slug: string, topics: Testimonial["topics"], featured = false): Testimonial => ({
  name: slug,
  slug,
  role: "",
  organization: "",
  quote: "",
  topics,
  image: "",
  featured,
});

describe("content/testimonials.json", () => {
  it("tags every testimonial with at least one known topic", () => {
    for (const t of getTestimonials()) {
      expect(t.topics.length, t.slug).toBeGreaterThan(0);
      for (const topic of t.topics) expect(TESTIMONIAL_TOPICS, `${t.slug}: ${topic}`).toContain(topic);
      expect(new Set(t.topics).size, t.slug).toBe(t.topics.length);
    }
  });

  it("gives dates as real YYYY-MM-DD days", () => {
    for (const t of getTestimonials()) {
      if (t.date === undefined) continue;
      expect(t.date, t.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${t.date}T00:00:00Z`).toISOString().slice(0, 10), t.slug).toBe(t.date);
    }
  });

  it("fills in logos only with files that exist", () => {
    const withLogo = getTestimonials().filter((t) => t.logo);
    expect(withLogo.length).toBeGreaterThan(0);
    for (const t of withLogo) expect(t.logo, t.slug).toMatch(/^\/images\/organizations\//);
  });

  it("has enough mentoring quotes for /mentoring", () => {
    expect(testimonialsByTopic(getTestimonials(), "mentoring").length).toBeGreaterThanOrEqual(6);
  });
});

describe("testimonialsByTopic", () => {
  const list = [make("a", ["mentoring"]), make("b", ["ai"]), make("c", ["mentoring", "ai"], true), make("d", ["ai"])];

  it("keeps only the topic, featured first, then file order", () => {
    expect(testimonialsByTopic(list, "ai").map((t) => t.slug)).toEqual(["c", "b", "d"]);
  });

  it("stops at the limit", () => {
    expect(testimonialsByTopic(list, "ai", 2).map((t) => t.slug)).toEqual(["c", "b"]);
  });

  it("returns nothing for a topic no one has", () => {
    expect(testimonialsByTopic(list, "teaching")).toEqual([]);
  });
});

describe("testimonialsNewestFirst", () => {
  it("sorts by date, newest first, and keeps undated ones last in file order", () => {
    const list = [
      { ...make("old", ["ai"]), date: "2019-01-01" },
      make("undated-a", ["ai"]),
      { ...make("new", ["ai"]), date: "2026-12-04" },
      make("undated-b", ["ai"]),
      { ...make("mid", ["ai"]), date: "2023-03-02" },
    ];
    expect(testimonialsNewestFirst(list).map((t) => t.slug)).toEqual(["new", "mid", "old", "undated-a", "undated-b"]);
  });

  it("doesn't change the list it gets", () => {
    const list = [{ ...make("a", ["ai"]), date: "2019-01-01" }, { ...make("b", ["ai"]), date: "2026-01-01" }];
    testimonialsNewestFirst(list);
    expect(list.map((t) => t.slug)).toEqual(["a", "b"]);
  });
});

describe("testimonialLogo", () => {
  const orgLogos = new Map([["slack", "/images/organizations/slack.png"]]);
  const files = new Set(["/images/organizations/lyft.svg", "/images/organizations/university-of-california-santa-cruz.png"]);
  const exists = (p: string) => files.has(p);

  it("uses the organization's stored logo first", () => {
    expect(testimonialLogo("Slack", orgLogos, exists)).toBe("/images/organizations/slack.png");
  });

  it("falls back to a logo file named after the organization", () => {
    expect(testimonialLogo("Lyft", orgLogos, exists)).toBe("/images/organizations/lyft.svg");
    expect(testimonialLogo("University of California, Santa Cruz", orgLogos, exists)).toBe(
      "/images/organizations/university-of-california-santa-cruz.png",
    );
  });

  it("has none for unknown, blank or freelance organizations", () => {
    expect(testimonialLogo("Karl", orgLogos, exists)).toBeUndefined();
    expect(testimonialLogo("", orgLogos, exists)).toBeUndefined();
    expect(testimonialLogo("Self-Employed", orgLogos, exists)).toBeUndefined();
  });
});
