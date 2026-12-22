import { describe, expect, it } from "vitest";
import {
  MARKER,
  buildComment,
  buildSlackText,
  buildUserMessage,
  collectProse,
  parsePrivateRules,
  splitFindings,
  systemPrompt,
} from "./agent-judge.mjs";

const patch = (lines: string[]) => ["@@ -1,1 +1,3 @@", " unchanged", ...lines].join("\n");

describe("collectProse", () => {
  it("keeps added lines from post, data and page files only", () => {
    const prose = collectProse([
      { filename: "content/posts/hello.mdx", patch: patch(["+Hello there", "-Old line", "+++ b/x"]) },
      { filename: "app/about/page.tsx", patch: patch(["+<p>About me</p>"]) },
      { filename: "lib/content.ts", patch: patch(["+const x = 1;"]) },
      { filename: "components/ui/card.stories.tsx", patch: patch(["+story"]) },
      { filename: "app/page.test.tsx", patch: patch(["+test"]) },
      { filename: "content/posts/no-patch.mdx" },
    ]);
    expect(prose).toBe(
      "--- content/posts/hello.mdx\nHello there\n\n--- app/about/page.tsx\n<p>About me</p>",
    );
  });

  it("drops image URL lines and blank lines", () => {
    const prose = collectProse([
      {
        filename: "content/posts/a.mdx",
        patch: patch(['+featuredImage: "/images/a.jpg"', "+   ", "+Real words"]),
      },
    ]);
    expect(prose).toBe("--- content/posts/a.mdx\nReal words");
  });

  it("returns an empty string when nothing qualifies", () => {
    expect(collectProse([{ filename: "package.json", patch: patch(["+{}"]) }])).toBe("");
  });
});

describe("buildUserMessage", () => {
  it("includes the title, description and copy", () => {
    const text = buildUserMessage({ title: "Add post", body: "Why" }, "copy");
    expect(text).toContain("PR TITLE: Add post");
    expect(text).toContain("PR DESCRIPTION:\nWhy");
    expect(text).toContain("ADDED SITE COPY:\ncopy");
  });

  it("marks a missing description and copy", () => {
    const text = buildUserMessage({ title: "T", body: null }, "");
    expect(text).toContain("PR DESCRIPTION:\n(none)");
    expect(text).toContain("ADDED SITE COPY:\n(none)");
  });
});

describe("systemPrompt", () => {
  it("starts with the rubric and asks not to restate it", () => {
    const prompt = systemPrompt("RUBRIC");
    expect(prompt.startsWith("RUBRIC")).toBe(true);
    expect(prompt).toContain("must not restate");
  });
});

describe("parsePrivateRules and splitFindings", () => {
  const findings = [
    { rule: 1, quote: "a", reason: "x" },
    { rule: 3, quote: "b", reason: "y" },
  ];

  it("treats every rule as private by default", () => {
    expect(parsePrivateRules(undefined)).toBe("all");
    expect(parsePrivateRules(" all ")).toBe("all");
    const { publicFindings, privateFindings } = splitFindings(findings, "all");
    expect(publicFindings).toEqual([]);
    expect(privateFindings).toHaveLength(2);
  });

  it("splits by the listed rule numbers", () => {
    const rules = parsePrivateRules("3, 4,x");
    expect(rules).toEqual(new Set([3, 4]));
    const { publicFindings, privateFindings } = splitFindings(findings, rules);
    expect(publicFindings.map((f) => f.rule)).toEqual([1]);
    expect(privateFindings.map((f) => f.rule)).toEqual([3]);
  });
});

describe("buildComment", () => {
  it("says so when nothing is found", () => {
    const body = buildComment({ publicFindings: [], privateCount: 0 });
    expect(body.startsWith(MARKER)).toBe(true);
    expect(body).toContain("No issues found");
  });

  it("lists public findings and only counts private ones", () => {
    const body = buildComment({
      publicFindings: [{ rule: 1, quote: "Old\nword", reason: "Use the  new word." }],
      privateCount: 2,
      slackSent: true,
    });
    expect(body).toContain('- "Old word": Use the new word.');
    expect(body).toContain("- 2 other notes were sent privately.");
    expect(body).not.toContain("rule");
  });

  it("uses the singular and says when it couldn't send", () => {
    expect(buildComment({ publicFindings: [], privateCount: 1, slackSent: true })).toContain(
      "- 1 other note was sent privately.",
    );
    const body = buildComment({ publicFindings: [], privateCount: 1, slackSent: false });
    expect(body).toContain("- 1 other note couldn't be sent privately.");
  });

  it("says it couldn't run, with no details", () => {
    expect(buildComment({ failed: true })).toContain("couldn't run");
  });
});

describe("buildSlackText", () => {
  it("lists each private finding with its rule", () => {
    const text = buildSlackText("https://github.com/o/r/pull/1", [
      { rule: 3, quote: "a quote", reason: "Cut it." },
    ]);
    expect(text).toContain("1 private item(s) on https://github.com/o/r/pull/1");
    expect(text).toContain('• (3) "a quote": Cut it.');
  });
});
