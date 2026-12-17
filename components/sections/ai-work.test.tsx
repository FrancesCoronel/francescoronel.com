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
      else expect(html).toContain(`alt="${item.imageAlt!.replace(/"/g, "&quot;").replace(/'/g, "&#x27;")}"`);
    }
  });

  it("links only to posts and roles that exist, or the public Speck write-up", () => {
    const posts = new Set(getAllBlogPosts().map((p) => `/posts/${p.slug}`));
    const roles = new Set(getExperiences().map((e) => `/experience/${e.slug}`));
    const external = new Set(["https://slack.engineering/speck-we-moved-the-agent-not-the-work/"]);
    for (const { href } of AI_WORK_ITEMS) expect(posts.has(href) || roles.has(href) || external.has(href)).toBe(true);
  });

  it("leads with the catalog, the gateway and Speck", () => {
    expect(AI_WORK_ITEMS.slice(0, 3).map((i) => i.title)).toEqual(["AI tooling catalog", "AI model gateway", "Speck"]);
  });

  it("uses the section class it is given", () => {
    expect(renderToStaticMarkup(<AiWork sectionClassName="py-16" />)).toContain('class="py-16"');
  });

  it("falls back to a tile when a card has neither emoji nor image, and to empty alt text", () => {
    const html = renderToStaticMarkup(
      <AiWork
        items={[
          { kind: "A", title: "One", description: "d", href: "/posts/a" },
          { kind: "B", title: "Two", description: "d", href: "/posts/b", image: "/b.jpg" },
        ]}
      />,
    );
    expect(html).toContain('data-emoji-tile="🤖"');
    expect(html).toContain('alt=""');
  });

  it("shows teammates' quotes only when it gets some", () => {
    expect(renderToStaticMarkup(<AiWork />)).not.toContain("What teammates say");
    const quote = {
      name: "Ada Lovelace",
      slug: "ada-lovelace",
      role: "Engineer",
      organization: "",
      quote: "Frances made our agents useful.",
      topics: ["ai" as const],
      image: "",
      featured: false,
    };
    const html = renderToStaticMarkup(<AiWork testimonials={[quote]} />);
    expect(html).toContain("What teammates say");
    expect(html).toContain("Frances made our agents useful.");
  });
});
