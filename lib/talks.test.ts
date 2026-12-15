import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { getAllPosts } from "./content";
import { getAllTalks, getTalk, mdxToPlainText, parseTalk, splitSlides } from "./talks";

const deck = (body = "") => `---
title: "Demo"
date: "2024-05-01"
event: "DemoConf"
slides:
  - image: "/images/talks/demo/01.webp"
    text: |-
      Hello 👋🏽
      second line
  - image: "/images/talks/demo/02.webp"
    notes: "Pause here"
---
${body}`;

describe("parseTalk", () => {
  it("reads image slides from the frontmatter and numbers them", () => {
    const talk = parseTalk("demo", deck())!;
    expect(talk).toMatchObject({ slug: "demo", title: "Demo", event: "DemoConf", date: "2024-05-01", cover: "/images/talks/demo/01.webp" });
    expect(talk.slides).toEqual([
      { number: 1, image: "/images/talks/demo/01.webp", text: "Hello 👋🏽\nsecond line" },
      { number: 2, image: "/images/talks/demo/02.webp", text: "", notes: "Pause here" },
    ]);
  });

  it("adds HTML slides from the body after the image slides", () => {
    const talk = parseTalk("demo", deck("# One\n\n---\n\n## Two\n\n**bold** [link](/x)\n"))!;
    expect(talk.slides.map((s) => s.number)).toEqual([1, 2, 3, 4]);
    expect(talk.slides[2]).toMatchObject({ mdx: "# One", text: "One" });
    expect(talk.slides[3].text).toBe("Two\n\nbold link");
  });

  it("skips drafts", () => {
    expect(parseTalk("demo", deck().replace('title: "Demo"', 'title: "Demo"\ndraft: true'))).toBeNull();
  });
});

describe("splitSlides", () => {
  it("splits on --- lines but not inside code fences", () => {
    expect(splitSlides("a\n---\n```md\n---\n```\n---\n\n")).toEqual(["a", "```md\n---\n```"]);
  });
});

describe("mdxToPlainText", () => {
  it("drops markup and keeps the words", () => {
    expect(mdxToPlainText('<Callout>Hi</Callout> ![A cat](/c.png) `code`')).toBe("Hi A cat code");
  });
});

describe("talk files", () => {
  const talks = getAllTalks();
  const postSlugs = new Set(getAllPosts().map((p) => p.slug));

  it("rejects slugs that aren't file-safe", () => {
    expect(getTalk("../posts/x")).toBeNull();
  });

  it.each(talks.map((t) => [t.slug, t] as const))("%s has a title, date, slides and only real posts and pictures", (_slug, talk) => {
    expect(talk.title).toBeTruthy();
    expect(talk.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(talk.slides.length).toBeGreaterThan(0);
    if (talk.post) expect(postSlugs.has(talk.post)).toBe(true);
    for (const s of talk.slides) {
      if (s.image?.startsWith("/")) expect(fs.existsSync(path.join(process.cwd(), "public", s.image))).toBe(true);
      else if (s.image) expect(s.image).toMatch(/^https:\/\/gzqhczl3ehdy3foa\.public\.blob\.vercel-storage\.com\//);
    }
  });
});
