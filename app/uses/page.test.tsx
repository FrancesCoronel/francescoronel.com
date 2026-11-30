import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import UsesPage, { metadata } from "./page";

describe("app/uses/page", () => {
  it("exports metadata for the uses page", () => {
    expect(metadata.title).toBe("Uses");
    expect(metadata.alternates?.canonical).toBe("https://francescoronel.com/uses");
  });

  it("renders every tool with a logo", () => {
    const html = renderToStaticMarkup(<UsesPage />);
    expect(html).toContain("What I Use 🛠️");
    expect(html).toContain('href="https://app.warp.dev/referral/NPZPRR"');
    expect(html).toContain('alt="Warp"');
    expect(html).toContain('alt="Monarch"');
    expect(html).not.toContain('<span class="mt-0.5 text-2xl">');
  });

  it("renders the terminal setup from the dotfiles repo", () => {
    const html = renderToStaticMarkup(<UsesPage />);
    expect(html).toContain("Terminal &amp; Shell");
    expect(html).toContain('href="https://github.com/FrancesCoronel/dotfiles"');
    expect(html).toContain('alt="Starship"');
    expect(html).toContain('alt="Zed"');
  });
});
