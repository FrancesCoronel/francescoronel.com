import fs from "fs";
import path from "path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getAllPosts } from "./content";
import { getAllTalks, getTalk, getTalksForPost, mdxToPlainText, parseTalk, slideTextParts, splitNotes, splitSlides } from "./talks";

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

  it("reads optional fields, unquoted dates and decks with only HTML slides", () => {
    const talk = parseTalk(
      "html",
      '---\ntitle: "Only HTML"\ndate: 2024-05-01\nlocation: "Oakland"\nvideo: "https://youtu.be/x"\npost: "p"\noriginalUrl: "https://speakerdeck.com/x"\nexcerpt: "Hi"\n---\n# Hello\n',
    )!;
    expect(talk).toMatchObject({ date: "2024-05-01", location: "Oakland", video: "https://youtu.be/x", post: "p", originalUrl: "https://speakerdeck.com/x", excerpt: "Hi" });
    expect(talk.cover).toBeUndefined();
    expect(talk.slides).toEqual([{ number: 1, text: "Hello", mdx: "# Hello" }]);
  });

  it("uses the cover from the frontmatter for a deck of HTML slides", () => {
    const talk = parseTalk("html", '---\ntitle: "Only HTML"\ndate: "2024-05-01"\ncover: "/images/talks/html/cover.webp"\n---\n# Hello\n')!;
    expect(talk.cover).toBe("/images/talks/html/cover.webp");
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

describe("splitNotes", () => {
  it("moves everything after a Notes: line into the notes", () => {
    expect(splitNotes("# Hi\n\nNotes: Say hello\nThen wave")).toEqual({ mdx: "# Hi", notes: "Say hello\nThen wave" });
    expect(splitNotes("# Hi\nNote:\n\n- Breathe")).toEqual({ mdx: "# Hi", notes: "- Breathe" });
  });

  it("leaves slides without notes, and Notes: inside code, alone", () => {
    expect(splitNotes("# Hi")).toEqual({ mdx: "# Hi" });
    expect(splitNotes("# Hi\nNotes:")).toEqual({ mdx: "# Hi" });
    expect(splitNotes("```yaml\nnotes: x\n```")).toEqual({ mdx: "```yaml\nnotes: x\n```" });
  });

  it("gives HTML slides their notes in parseTalk", () => {
    const talk = parseTalk("demo", "---\ntitle: Demo\ndate: 2024-01-01\n---\n# One\n\nNotes: Pause\n---\n# Two\n");
    expect(talk?.slides.map((s) => s.notes)).toEqual(["Pause", undefined]);
    expect(talk?.slides[0].text).toBe("One");
  });
});

describe("mdxToPlainText", () => {
  it("drops markup and keeps the words", () => {
    expect(mdxToPlainText('<Callout>Hi</Callout> ![A cat](/c.png) `code`')).toBe("Hi A cat code");
  });
});

describe("getAllTalks", () => {
  afterEach(() => vi.restoreAllMocks());

  it("lists published decks newest first", () => {
    const files: Record<string, string> = {
      "old.mdx": '---\ntitle: "Old"\ndate: "2019-01-01"\n---\nHi\n',
      "new.mdx": '---\ntitle: "New"\ndate: "2024-01-01"\n---\nHi\n',
      "draft.mdx": '---\ntitle: "Draft"\ndate: "2025-01-01"\ndraft: true\n---\nHi\n',
    };
    vi.spyOn(fs, "readdirSync").mockReturnValue([...Object.keys(files), "notes.txt"] as unknown as ReturnType<typeof fs.readdirSync>);
    vi.spyOn(fs, "existsSync").mockReturnValue(true);
    vi.spyOn(fs, "readFileSync").mockImplementation(((file: string) => files[path.basename(file)]) as unknown as typeof fs.readFileSync);
    expect(getAllTalks().map((t) => t.slug)).toEqual(["new", "old"]);
  });
});

describe("talk files", () => {
  const talks = getAllTalks();
  const postSlugs = new Set(getAllPosts().map((p) => p.slug));

  it("rejects slugs that aren't file-safe or don't exist", () => {
    expect(getTalk("../posts/x")).toBeNull();
    expect(getTalk("no-such-talk")).toBeNull();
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

describe("getTalksForPost", () => {
  it("finds the decks that name a post", () => {
    expect(getTalksForPost("typescript-101").map((t) => t.slug)).toContain("typescript-101");
    expect(getTalksForPost("no-such-post")).toEqual([]);
  });
});

describe("slideTextParts", () => {
  it("turns URLs and bare domains into links and leaves the rest as text", () => {
    expect(slideTextParts("See typescriptlang.org/play.")).toEqual([
      { text: "See " },
      { text: "typescriptlang.org/play", href: "https://typescriptlang.org/play" },
      { text: "." },
    ]);
    expect(slideTextParts("1. Logo: https://example.com/a (thanks)")).toEqual([
      { text: "1. Logo: " },
      { text: "https://example.com/a", href: "https://example.com/a" },
      { text: " (thanks)" },
    ]);
    expect(slideTextParts("No links here")).toEqual([{ text: "No links here" }]);
    expect(slideTextParts("https://a.com https://b.org")).toEqual([
      { text: "https://a.com", href: "https://a.com" },
      { text: " " },
      { text: "https://b.org", href: "https://b.org" },
    ]);
  });
});
