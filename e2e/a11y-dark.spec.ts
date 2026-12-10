/**
 * Zero axe-core violations (WCAG 2 AA) in dark mode.
 *
 * The web-quality gate in pr.yml checks these pages in light mode only, which
 * is how dark palette contrast regressions got through. Keep this list in
 * step with the urls in pr.yml.
 */

import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

const PAGES = [
  "/",
  "/about",
  "/giving",
  "/contact",
  "/speaking",
  "/mentoring",
  "/organizations",
  "/organizations/slack",
  "/posts",
  "/posts/i-think-im-becoming-a-cracked-engineer",
  "/posts/ai-engineer-conference-2026",
  "/tags/yearly-reflection",
  "/categories/awards",
];

test.use({ colorScheme: "dark" });

for (const path of PAGES) {
  test(`${path} — no WCAG AA violations in dark mode`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
      .analyze();
    const found = violations.flatMap((v) =>
      v.nodes.map((n) => `${v.id}: ${n.target.join(" ")} — ${n.failureSummary?.split("\n")[1]?.trim() ?? v.help}`),
    );
    expect(found, found.join("\n")).toEqual([]);
  });
}
