import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without type declarations
import { checkDoc } from "./check-docs.mjs";

const ctx = {
  scripts: new Set(["dev", "build"]),
  exists: (p: string) => ["README.md", "lib/content.ts", "lib", "package.json"].includes(p),
};

describe("docs check", () => {
  it("passes a doc that matches the repo", () => {
    const doc = "Run `npm run dev`. See [content](./lib/content.ts) and `lib/`.\n";
    expect(checkDoc("README.md", doc, ctx)).toEqual([]);
  });

  it("flags missing scripts, links and paths with their line", () => {
    const doc = "intro\n`npm run nope`\n[x](./gone.md) and `lib/old.ts`\n";
    expect(checkDoc("README.md", doc, ctx)).toEqual([
      "README.md:2 `npm run nope` is not a script in package.json",
      "README.md:3 link to `./gone.md` points at a missing file",
      "README.md:3 `lib/old.ts` does not exist",
    ]);
  });

  it("resolves links relative to the doc's folder", () => {
    expect(checkDoc(".github/CONTRIBUTING.md", "[license](../package.json)", ctx)).toEqual([]);
  });

  it("skips URLs, anchors, site paths, placeholders and code blocks", () => {
    const doc = "[a](https://x.com) [b](#top) [c](/posts) `content/posts/<slug>.mdx`\n```\n[d](./gone.md)\n```\n";
    expect(checkDoc("README.md", doc, ctx)).toEqual([]);
  });

  it("holds only the README to the no versions or counts rule", () => {
    const doc = "Built on Next.js 16 with 700 blog posts.";
    expect(checkDoc("README.md", doc, ctx)).toEqual([
      'README.md:1 "Next.js 16" is a hardcoded version (package.json is the source of truth)',
      'README.md:1 "700 blog posts" is a hardcoded count',
    ]);
    expect(checkDoc("AGENTS.md", doc, ctx)).toEqual([]);
  });
});
