import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getOrganizations, getTestimonials } from "@/lib/content";
import { inviteHref, organizerTestimonialSlugs, pastJudging, proofOrgSlugs, speakingOffers } from "./speaking";

describe("lib/speaking", () => {
  it("builds invite links that say where the visitor came from", () => {
    expect(inviteHref("home")).toBe("/speaking?ref=home#invite");
    expect(inviteHref("a b")).toBe("/speaking?ref=a%20b#invite");
  });

  it("leads with the featured talk and keeps judging last", () => {
    expect(speakingOffers[0].id).toBe("shared-ai-config-talk");
    expect(speakingOffers.at(-1)?.id).toBe("hackathon-judge");
    expect(new Set(speakingOffers.map((o) => o.id)).size).toBe(speakingOffers.length);
  });

  it("only lists judging roles that have a post", () => {
    for (const role of pastJudging) {
      expect(existsSync(path.join(process.cwd(), "content/posts", `${role.postSlug}.mdx`))).toBe(true);
    }
  });

  it("points at organizations and testimonials that exist", () => {
    const orgs = new Set(getOrganizations().map((o) => o.slug));
    for (const slug of proofOrgSlugs) expect(orgs.has(slug)).toBe(true);
    const testimonials = new Set(getTestimonials().map((t) => t.slug));
    for (const slug of organizerTestimonialSlugs) expect(testimonials.has(slug)).toBe(true);
  });
});
