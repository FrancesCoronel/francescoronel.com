import { describe, expect, it } from "vitest";
import { countLabel, getIdeas, IDEA_KINDS, IDEA_TOPICS } from "./ideas";

const SKIN_TONE_BASES = ["✍", "👋", "🤝", "💪", "🙅", "👩", "🧒", "👵", "🙌", "👏", "👍"];

describe("content/ideas.json", () => {
  const ideas = getIdeas();

  it("has ideas of every kind it claims", () => {
    expect(ideas.length).toBeGreaterThan(0);
    for (const idea of ideas) {
      expect(IDEA_KINDS).toContain(idea.kind);
      expect(idea.topics.length).toBeGreaterThan(0);
      for (const topic of idea.topics) expect(IDEA_TOPICS).toContain(topic);
    }
  });

  it("gives every idea a unique, anchor-safe slug", () => {
    const slugs = ideas.map((i) => i.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("lists AI ideas first within each kind", () => {
    for (const kind of IDEA_KINDS) {
      const ofKind = ideas.filter((i) => i.kind === kind);
      const firstNonAi = ofKind.findIndex((i) => !i.topics.includes("ai"));
      if (firstNonAi === -1) continue;
      expect(ofKind.slice(firstNonAi).some((i) => i.topics.includes("ai"))).toBe(false);
    }
  });

  it("keeps the site's copy rules: no em dashes, medium skin tone on people emoji", () => {
    for (const idea of ideas) {
      const text = `${idea.title} ${idea.blurb ?? ""}`;
      expect(text).not.toContain("—");
      for (const base of SKIN_TONE_BASES) {
        if (idea.emoji.startsWith(base)) expect(idea.emoji).toContain("🏽");
      }
    }
  });

  it("dates ideas to plausible years", () => {
    for (const idea of ideas) {
      if (idea.year !== undefined) {
        expect(idea.year).toBeGreaterThanOrEqual(2012);
        expect(idea.year).toBeLessThanOrEqual(new Date().getFullYear());
      }
    }
  });
});

describe("countLabel", () => {
  it("uses the singular for one and the plural otherwise", () => {
    expect(countLabel("story", 1)).toBe("1 story");
    expect(countLabel("story", 6)).toBe("6 stories");
  });
});
