import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import DesignSystemPage, { metadata } from "./page";

describe("app/design-system/page", () => {
  it("exports metadata for the design system page", () => {
    expect(metadata.title).toBe("Design System");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/design-system");
  });

  it("renders a swatch for every navy, horchata and dark mode color", () => {
    const html = renderToStaticMarkup(<DesignSystemPage />);
    expect(html).toContain('style="background-color:#253137"');
    expect(html).toContain(">navy-900</p>");
    expect(html).toContain('style="background-color:#b8352d"');
    expect(html).toContain(">horchata-600</p>");
    expect(html).toContain('style="background-color:#0f1012"');
    expect(html.match(/class="h-16 w-full rounded-lg"/g)).toHaveLength(41);
  });

  it("renders a live swatch for every semantic token", () => {
    const html = renderToStaticMarkup(<DesignSystemPage />);
    for (const token of ["surface", "surface-muted", "surface-raised", "ink", "ink-muted", "line", "brand", "brand-fill", "on-brand"]) {
      expect(html).toContain(`bg-${token}"`);
    }
  });

  it("renders a pill for every status color", () => {
    const html = renderToStaticMarkup(<DesignSystemPage />);
    for (const status of ["success", "info", "warning", "danger"]) {
      expect(html).toContain(`bg-${status}-soft text-${status}"`);
    }
  });

  it("renders the typography scale", () => {
    const html = renderToStaticMarkup(<DesignSystemPage />);
    expect(html).toContain("text-5xl");
    expect(html).toContain("68px (4.25rem)");
    expect(html).toContain("Large hero text");
    expect(html).toContain("76px (4.75rem)");
  });

  it("uses a section header with an emoji for every section", () => {
    const html = renderToStaticMarkup(<DesignSystemPage />);
    for (const title of ["Colors 🎨", "Typography 🔤", "Spacing &amp; Layout 📐", "Buttons &amp; Forms 🔘", "Cards &amp; Media 🖼️", "Post Patterns 📝", "Accessibility ♿"]) {
      expect(html).toContain(title);
    }
  });

  it("shows the newer patterns: photo cards, post covers, logos and the table of contents", () => {
    const html = renderToStaticMarkup(<DesignSystemPage />);
    expect(html).toContain("Photo Card");
    expect(html).toContain("Post Cover");
    expect(html).toContain("github-dark.png");
    expect(html).toContain('aria-label="Table of contents"');
  });

  it("no longer documents the Cabin fallback font", () => {
    expect(renderToStaticMarkup(<DesignSystemPage />)).not.toContain("Cabin");
  });

  // Fails when a color is added to @theme in app/globals.css without a swatch here
  it("documents every color token in the @theme block", () => {
    const css = readFileSync("app/globals.css", "utf8");
    const start = css.indexOf("@theme");
    const theme = css.slice(start, css.indexOf("\n}", start));
    const tokens = [...theme.matchAll(/--color-([a-z0-9-]+):/g)].map((m) => m[1]);
    expect(tokens.length).toBeGreaterThan(40);
    const html = renderToStaticMarkup(<DesignSystemPage />);
    expect(tokens.filter((t) => !html.includes(t))).toEqual([]);
  });
});
