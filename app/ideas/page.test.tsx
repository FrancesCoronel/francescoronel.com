import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import IdeasPage, { metadata } from "./page";
import { getIdeas } from "@/lib/ideas";

describe("app/ideas/page", () => {
  it("exports metadata for the ideas page", () => {
    expect(metadata.title).toBe("Ideas");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/ideas");
  });

  it("server-renders every idea with its own anchor so search engines see them all", () => {
    const html = renderToStaticMarkup(<IdeasPage />);
    expect(html).toContain("Ideas 💡");
    expect(html).toContain("The Idea Board 📌");
    for (const idea of getIdeas()) {
      expect(html).toContain(`id="${idea.slug}"`);
      expect(html).toContain(`href="#${idea.slug}"`);
    }
  });

  it("describes the ideas as a CollectionPage ItemList in JSON-LD", () => {
    const html = renderToStaticMarkup(<IdeasPage />);
    const match = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/);
    expect(match).not.toBeNull();
    const data = JSON.parse(match![1]);
    expect(data["@type"]).toBe("CollectionPage");
    expect(data.mainEntity.numberOfItems).toBe(getIdeas().length);
    expect(data.mainEntity.itemListElement[0].item.url).toBe(
      `https://francescoronel.com/ideas#${getIdeas()[0].slug}`,
    );
  });
});
