import { describe, expect, it } from "vitest";
import { getTestimonials } from "@/lib/content";
import type { Testimonial } from "@/lib/types";
import { TESTIMONIAL_TOPICS, testimonialsByTopic } from "./testimonials";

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
