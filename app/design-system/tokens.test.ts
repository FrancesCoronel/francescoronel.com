import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BEGIN_MARKER,
  END_MARKER,
  cssVarName,
  extractGeneratedCss,
  paletteSwatches,
  renderTokenCss,
  replaceGeneratedCss,
  resolveValue,
  tokens,
  type DesignTokens,
} from "@/lib/design-tokens";

const globalsCss = fs.readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");

describe("design tokens", () => {
  it("app/globals.css matches design-tokens/tokens.json (run `npm run tokens` if this fails)", () => {
    expect(extractGeneratedCss(globalsCss)).toBe(renderTokenCss());
  });

  it("keeps every token variable inside the generated block", () => {
    const start = globalsCss.indexOf(BEGIN_MARKER);
    const end = globalsCss.indexOf(END_MARKER) + END_MARKER.length;
    const outside = globalsCss.slice(0, start) + globalsCss.slice(end);
    const tokenDeclaration =
      /^\s*(--(?:color|font|text|radius|container|shadow|elevation)-[\w-]+|--(?:surface|ink|line|brand|on-brand|success|info|warning|danger|background|foreground)[\w-]*)\s*:/m;
    expect(outside.match(tokenDeclaration)?.[1]).toBeUndefined();
  });

  it("has exactly one generated block", () => {
    expect(globalsCss.split(BEGIN_MARKER)).toHaveLength(2);
    expect(globalsCss.split(END_MARKER)).toHaveLength(2);
  });

  it("keeps the values the site shipped with", () => {
    const css = renderTokenCss();
    expect(css).toContain("--color-navy-900: #253137;");
    expect(css).toContain("--color-navy-900: #0f1012; /* page */");
    expect(css).toContain("--color-accent: #9e2b25;");
    expect(css).toContain("--surface: var(--color-horchata-50);");
    expect(css).toContain("--surface: var(--color-navy-900);");
    expect(css).toContain("--text-base--line-height: 2rem;");
    expect(css).toContain("--container-max: 1200px;");
    expect(css).toContain("--radius-2xl: 1rem;");
    expect(css).toContain("--shadow-card: var(--elevation-card);");
  });

  it("maps token paths to CSS variable names", () => {
    expect(cssVarName("color.navy.900")).toBe("--color-navy-900");
    expect(cssVarName("color.accent")).toBe("--color-accent");
    expect(cssVarName("color.accent.DEFAULT")).toBe("--color-accent");
    expect(cssVarName("color.accent.light")).toBe("--color-accent-light");
    expect(cssVarName("color.semantic.surface")).toBe("--surface");
    expect(cssVarName("font.family.latina")).toBe("--font-latina");
    expect(() => cssVarName("spacing.container-max")).toThrow(/Unknown token reference/);
  });

  it("resolves references and rejects ones that point at nothing", () => {
    expect(resolveValue("{color.horchata.50}")).toBe("var(--color-horchata-50)");
    expect(resolveValue("{color.accent}")).toBe("var(--color-accent)");
    expect(resolveValue("#ffffff")).toBe("#ffffff");
    expect(() => resolveValue("{color.navy.42}")).toThrow(/points at nothing/);
    expect(() => resolveValue("{color.semantic.nope}")).toThrow(/points at nothing/);
  });

  it("rewrites only the generated block", () => {
    const changed = structuredClone(tokens) as DesignTokens;
    (changed.color.light.navy as Record<string, string>)["900"] = "#000000";
    const css = `a {}\n${BEGIN_MARKER}\nstale\n${END_MARKER}\nb {}\n`;
    const next = replaceGeneratedCss(css, changed);
    expect(next.startsWith(`a {}\n${BEGIN_MARKER}\n@theme {`)).toBe(true);
    expect(next.endsWith(`}\n${END_MARKER}\nb {}\n`)).toBe(true);
    expect(next).toContain("--color-navy-900: #000000;");
    expect(replaceGeneratedCss(next, changed)).toBe(next);
  });

  it("renders tokens without comments", () => {
    const strip = (node: unknown): unknown =>
      node && typeof node === "object"
        ? Object.fromEntries(
            Object.entries(node)
              .filter(([key]) => key !== "$comment" && key !== "comment")
              .map(([key, value]) => [key, strip(value)]),
          )
        : node;
    const plain = strip(tokens) as DesignTokens;
    plain.font.size["2xs"] = "1rem";
    const css = renderTokenCss(plain);
    expect(css).not.toContain("/*");
    expect(css).toContain("--text-2xs: 1rem;");
    expect(css).not.toContain("--text-2xs--line-height");
    expect(css).toContain("--color-navy-900: #0f1012;");
  });

  it("refuses a stylesheet without markers", () => {
    expect(() => extractGeneratedCss("body {}")).toThrow(/missing the BEGIN\/END/);
    expect(() => replaceGeneratedCss(`${END_MARKER}\n${BEGIN_MARKER}`)).toThrow(/missing the BEGIN\/END/);
  });

  it("feeds the /design-system swatches", () => {
    const swatches = paletteSwatches();
    expect(swatches.navy).toHaveLength(11);
    expect(swatches.horchata).toHaveLength(11);
    expect(swatches.dark).toContainEqual({ name: "navy-900", hex: "#0f1012" });
    expect(swatches.dark.slice(-2)).toEqual([
      { name: "accent-light", hex: "#e5534b" },
      { name: "brand-fill", hex: "#c2362e" },
    ]);
  });
});
