import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AiWork, AI_WORK_ITEMS } from "./ai-work";
import { getAllBlogPosts, getExperiences } from "@/lib/content";

describe("AiWork", () => {
  it("renders a labelled section with every card", () => {
    const html = renderToStaticMarkup(<AiWork />);
    expect(html).toContain("Building With AI Agents");
    for (const item of AI_WORK_ITEMS) {
      expect(html).toContain(`href="${item.href}"`);
      if (item.emoji) expect(html).toContain(`data-emoji-tile="${item.emoji}"`);
      else expect(html).toContain(`alt="${item.imageAlt!.replace(/"/g, "&quot;")}"`);
    }
  });

  it("links only to posts and roles that exist", () => {
    const posts = new Set(getAllBlogPosts().map((p) => `/posts/${p.slug}`));
    const roles = new Set(getExperiences().map((e) => `/experience/${e.slug}`));
    for (const { href } of AI_WORK_ITEMS) expect(posts.has(href) || roles.has(href)).toBe(true);
  });

  it("uses the section class it is given", () => {
    expect(renderToStaticMarkup(<AiWork sectionClassName="py-16" />)).toContain('class="py-16"');
  });
});
