import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getDarkLogoSrc } from "./logo-variants";

describe("getDarkLogoSrc", () => {
  it("returns the -dark companion for logos that have one", () => {
    expect(getDarkLogoSrc("/images/organizations/github.png")).toBe(
      "/images/organizations/github-dark.png",
    );
    expect(getDarkLogoSrc("/images/organizations/notion.svg")).toBe(
      "/images/organizations/notion-dark.svg",
    );
  });

  it("returns null for logos without one", () => {
    expect(getDarkLogoSrc("/images/organizations/slack.png")).toBeNull();
    expect(getDarkLogoSrc("")).toBeNull();
    expect(getDarkLogoSrc(null)).toBeNull();
    expect(getDarkLogoSrc(undefined)).toBeNull();
  });

  it("points at files that exist", () => {
    const dir = path.join(process.cwd(), "public/images/organizations");
    for (const file of fs.readdirSync(dir)) {
      const dark = getDarkLogoSrc(`/images/organizations/${file}`);
      if (dark) expect(fs.existsSync(path.join(process.cwd(), "public", dark))).toBe(true);
    }
  });
});
