/**
 * Zero axe-core violations (WCAG 2 AA) in light and dark mode, at desktop and
 * phone sizes (the chromium and Mobile Chrome projects).
 *
 * This is the site's axe gate. The web-quality shards in pr.yml run only
 * Lighthouse (whose accessibility score must still be 100), since running axe
 * there too took about 2 minutes per shard. Keep this list in step with the
 * urls in pr.yml.
 */

import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

const PAGES = [
  "/",
  "/about",
  "/giving",
  "/escape-rooms",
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

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme });

    for (const path of PAGES) {
      test(`${path} has no WCAG AA violations in ${scheme} mode`, async ({ page }) => {
        await page.goto(path);
        if (scheme === "dark") await expect(page.locator("html")).toHaveClass(/\bdark\b/);
        else await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
        const { violations } = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
          .analyze();
        const found = violations.flatMap((v) =>
          v.nodes.map((n) => `${v.id}: ${n.target.join(" ")} (${n.failureSummary?.split("\n")[1]?.trim() ?? v.help})`),
        );
        expect(found, found.join("\n")).toEqual([]);
      });
    }
  });
}
