import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { FeaturedProjects, FEATURED_PROJECTS } from "./featured-projects";
import { getPostSlugs } from "@/lib/content";

describe("FeaturedProjects", () => {
  it("renders a labelled section with every card", () => {
    const html = renderToStaticMarkup(<FeaturedProjects />);
    expect(html).toContain("Featured AI Projects ⭐");
    expect(html).toContain('href="/work"');
    for (const item of FEATURED_PROJECTS) {
      expect(html).toContain(`href="${item.href}"`);
      if (item.emoji) expect(html).toContain(`data-emoji-tile="${item.emoji}"`);
      else expect(html).toContain(`alt="${item.imageAlt!.replace(/"/g, "&quot;").replace(/'/g, "&#x27;")}"`);
    }
  });

  it("links only to posts or project pages that exist and local images that exist", () => {
    const slugs = new Set(getPostSlugs().map((s) => `/posts/${s}`));
    for (const { href, image } of FEATURED_PROJECTS) {
      expect(slugs.has(href)).toBe(true);
      if (image?.startsWith("/")) expect(existsSync(path.join(process.cwd(), "public", image))).toBe(true);
    }
  });

  it("shows only AI projects", () => {
    expect(FEATURED_PROJECTS.map((p) => p.title)).toEqual(["Splitwise MCP", "Madrina", "francescoronel.com"]);
  });

  it("applies a cover position only when one is set", () => {
    const html = renderToStaticMarkup(
      <FeaturedProjects
        items={[
          { kind: "A", title: "One", description: "d", href: "/posts/a", image: "/a.jpg", imageAlt: "a", imagePosition: "top" },
          { kind: "B", title: "Two", description: "d", href: "/posts/b", image: "/b.jpg", imageAlt: "b" },
        ]}
      />,
    );
    expect(html.match(/object-position:top/g)).toHaveLength(1);
  });

  it("shows an emoji tile instead of a photo when a card has an emoji", () => {
    const html = renderToStaticMarkup(
      <FeaturedProjects items={[{ kind: "A", title: "One", description: "d", href: "/posts/a", emoji: "🦉" }]} />,
    );
    expect(html).toContain('data-emoji-tile="🦉"');
    expect(html).toContain("%2Fimages%2Femoji%2F1f989.webp");
  });

  it("falls back to a tile when a card has neither emoji nor image, and to empty alt text", () => {
    const html = renderToStaticMarkup(
      <FeaturedProjects
        items={[
          { kind: "A", title: "One", description: "d", href: "/posts/a" },
          { kind: "B", title: "Two", description: "d", href: "/posts/b", image: "/b.jpg" },
        ]}
      />,
    );
    expect(html).toContain('data-emoji-tile="🛠️"');
    expect(html).toContain('alt=""');
  });
});
