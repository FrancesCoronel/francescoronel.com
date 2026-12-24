import { describe, expect, it } from "vitest";
import { detectSkills, matchesKeyword, skillKeywords } from "./suggest-page-updates.js";

const keywords = Object.values(skillKeywords as Record<string, string[]>).flat();

describe("matchesKeyword", () => {
  it.each(keywords)("matches %s on its own, not inside a longer word", (keyword) => {
    expect(matchesKeyword(`Notes (${keyword.toUpperCase()}), and more.`, keyword)).toBe(true);
    expect(matchesKeyword(keyword, keyword)).toBe(true);
    expect(matchesKeyword(`x${keyword}`, keyword)).toBe(false);
    expect(matchesKeyword(`${keyword}x`, keyword)).toBe(false);
    expect(matchesKeyword(`1${keyword}1`, keyword)).toBe(false);
  });

  it.each([
    ["ts", "posts about agents and projects"],
    ["oss", "across the team, at a loss"],
    ["aria", "Maria wrote it"],
    ["1:1", "11:11"],
    ["next.js", "nextajs"],
    ["react", "reaction"],
    ["dx", "édx"],
  ])("doesn't find %s in %j", (keyword, text) => {
    expect(matchesKeyword(text, keyword)).toBe(false);
  });

  it("matches a phrase that wraps onto the next line", () => {
    expect(matchesKeyword("an open\nsource project", "open source")).toBe(true);
    expect(matchesKeyword("open the source", "open source")).toBe(false);
  });
});

describe("detectSkills", () => {
  it("finds nothing in a post that only has the letters", () => {
    expect(detectSkills("Posts across projects: insights and results")).toEqual([]);
  });

  it("finds each skill once, plurals included", () => {
    expect(detectSkills("AI agents and MCP servers in TypeScript, with React components")).toEqual([
      "AI Agents",
      "TypeScript",
      "React",
    ]);
  });
});
