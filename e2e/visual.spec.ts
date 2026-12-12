/**
 * Visual regression: compares key pages and components with the baselines in
 * e2e/visual.spec.ts-snapshots/, in light and dark, at desktop and phone width.
 * A page that changes by more than 1% of its pixels fails, and the report
 * shows the expected, actual and diff images.
 *
 * Baselines are made in the Playwright Docker image CI uses, since fonts
 * render differently on other machines. Don't make them locally. After an
 * intentional change: Actions → "Update visual baselines" → run it on your
 * branch, and it commits the new images. A brand new screenshot gets its
 * baseline on its first CI run.
 *
 * Pages are captured at screen height (what you see before scrolling), so
 * adding a post doesn't move every baseline below it.
 */

import { test, expect, type Page } from "@playwright/test";

const PAGES = [
  { name: "home", path: "/" },
  { name: "about", path: "/about" },
  { name: "posts", path: "/posts" },
  { name: "post", path: "/posts/i-think-im-becoming-a-cracked-engineer" },
  { name: "speaking", path: "/speaking" },
  { name: "mentoring", path: "/mentoring" },
  { name: "contact", path: "/contact" },
  { name: "portfolio", path: "/portfolio" },
  { name: "testimonials", path: "/testimonials" },
  { name: "organizations", path: "/organizations" },
  { name: "tags", path: "/tags" },
  { name: "design-system", path: "/design-system" },
];

async function open(page: Page, path: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // The homepage "right now" chips show the time and what the pups are doing,
  // so pin the clock to keep them the same on every run
  await page.clock.setFixedTime(new Date("2026-06-15T19:00:00Z"));
  await page.goto(path);
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
  // The GitHub stars bar on /work only renders when the build could reach the
  // GitHub API, so hide it to keep the screenshot the same either way
  await page.addStyleTag({ content: "[data-live-github-stats] { display: none !important; }" });
  // Images on screen have finished loading (or failed), so nothing shifts mid-capture
  await page.waitForFunction(() =>
    Array.from(document.images)
      .filter((img) => {
        const box = img.getBoundingClientRect();
        return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
      })
      .every((img) => img.complete),
  );
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme });

    for (const { name, path } of PAGES) {
      test(`${name}`, async ({ page }) => {
        await open(page, path);
        await expect(page).toHaveScreenshot(`${name}-${scheme}.png`);
      });
    }

    test("footer", async ({ page }) => {
      await open(page, "/");
      const footer = page.getByRole("contentinfo");
      await footer.scrollIntoViewIfNeeded();
      await expect(footer).toHaveScreenshot(`footer-${scheme}.png`);
    });

    test("post table of contents", async ({ page }, info) => {
      test.skip(info.project.name === "visual-mobile", "the sidebar only shows on wide screens");
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, "/posts/i-think-im-becoming-a-cracked-engineer");
      const toc = page.getByRole("navigation", { name: "Table of contents" });
      await toc.locator("a").nth(2).click();
      await expect(toc).toHaveScreenshot(`toc-${scheme}.png`);
    });
  });
}

test("mobile menu open", async ({ page }, info) => {
  test.skip(info.project.name !== "visual-mobile", "phone only");
  await open(page, "/");
  await page.getByRole("button", { name: /menu|open nav/i }).first().click();
  await expect(page).toHaveScreenshot("mobile-menu-open.png");
});
