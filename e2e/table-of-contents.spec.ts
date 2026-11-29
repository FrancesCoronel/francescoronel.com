/**
 * "On this page" sidebar on posts: every link must land on its heading,
 * including headings that start or end with emoji (PR #280).
 */

import { test, expect } from "@playwright/test";

test.skip(({ isMobile }) => isMobile, "the sidebar only shows on wide screens");

// Wide enough for the sidebar, which only shows at the xl breakpoint
test.use({ viewport: { width: 1440, height: 900 } });

const POSTS = [
  "/posts/i-think-im-becoming-a-cracked-engineer",
  // Headings like "🛠️ What I've Been Working On"
  "/posts/the-unicorn-engineer-issue-1",
];

for (const path of POSTS) {
  test(`${path} — every link has a heading to land on`, async ({ page }) => {
    await page.goto(path);
    const toc = page.getByRole("navigation", { name: "Table of contents" });
    const links = toc.locator("a[href^='#']");
    expect(await links.count()).toBeGreaterThanOrEqual(3);

    for (const href of await links.evaluateAll((els) => els.map((a) => a.getAttribute("href")!))) {
      const id = decodeURIComponent(href.slice(1));
      await expect(page.locator(`[id="${id}"]`), `no element with id ${id}`).toHaveCount(1);
    }
  });

  test(`${path} — clicking a link shows that heading below the header`, async ({ page }) => {
    await page.goto(path);
    const toc = page.getByRole("navigation", { name: "Table of contents" });
    const last = toc.locator("a[href^='#']").last();
    const id = decodeURIComponent((await last.getAttribute("href"))!.slice(1));
    await last.click();

    const heading = page.locator(`[id="${id}"]`);
    await expect(heading).toBeInViewport();
    // Not hidden under the sticky header
    const header = await page.locator("header").first().boundingBox();
    await expect
      .poll(async () => (await heading.boundingBox())!.y)
      .toBeGreaterThanOrEqual(Math.floor((header?.y ?? 0) + (header?.height ?? 0)) - 1);
    await expect(toc.getByText(/\d+ of \d+/)).toBeVisible();
  });
}
