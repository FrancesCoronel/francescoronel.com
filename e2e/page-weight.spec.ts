/**
 * Page weight budgets: fails a PR that adds a lot of JavaScript, CSS, fonts
 * or images to a key page. Byte counts are steadier than Lighthouse's
 * performance score, which moves a few points run to run on CI runners.
 *
 * Measured on a production build at phone size (what loads before any
 * scrolling), compressed bytes as sent over the network. Budgets sit about
 * 20% above what each page loads today, so normal changes pass and a new
 * heavy dependency or a huge image doesn't. When a page has to grow, raise its
 * budget here in the same PR and say why.
 */

import { test, expect } from "@playwright/test";

test.skip(({ isMobile }) => !isMobile, "measured once, at phone size, where weight matters most");

const KB = 1024;

type Budget = { script: number; css: number; font: number; image: number; total: number };

// What every page shares (Next.js runtime, layout, nav, Latina Essential), with
// per-page room for images. Measured on the CI runner 2026-11-29: scripts
// 232-242 KB, CSS 16 KB, fonts 96-127 KB, images 18-342 KB, totals 439-798 KB.
// Measure in CI, not locally: a local run loaded about half the image bytes.
// CSS raised to 25 KB on 2026-12-21 for the themed card shadow tokens (24.1 KB measured).
const shared = { script: 290 * KB, css: 25 * KB, font: 160 * KB };

const PAGES: Record<string, Budget> = {
  // The AI work cards put a 16:9 photo above the fold on phones. At quality 70 CI measured 240 KB of images, 637 KB total
  "/": { ...shared, image: 290 * KB, total: 770 * KB },
  "/about": { ...shared, image: 120 * KB, total: 640 * KB },
  "/posts": { ...shared, image: 410 * KB, total: 960 * KB },
  "/posts/i-think-im-becoming-a-cracked-engineer": { ...shared, image: 160 * KB, total: 620 * KB },
  "/mentoring": { ...shared, image: 80 * KB, total: 570 * KB },
  "/organizations": { ...shared, image: 120 * KB, total: 660 * KB },
};

type Kind = keyof Omit<Budget, "total">;

function kindOf(url: string, initiatorType: string): Kind | "other" {
  const path = new URL(url).pathname;
  if (/\.(m?js)$/.test(path)) return "script";
  if (/\.css$/.test(path)) return "css";
  if (/\.(woff2?|ttf|otf)$/.test(path)) return "font";
  if (initiatorType === "img" || path.startsWith("/_next/image") || /\.(png|jpe?g|gif|webp|avif|svg)$/.test(path)) return "image";
  return "other";
}

for (const [path, budget] of Object.entries(PAGES)) {
  test(`${path} stays within its page weight budget`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");

    const entries = await page.evaluate(() => [
      ...performance.getEntriesByType("navigation"),
      ...performance.getEntriesByType("resource"),
    ].map((e) => {
      const r = e as PerformanceResourceTiming;
      return { url: r.name, initiatorType: r.initiatorType, bytes: r.transferSize || r.encodedBodySize };
    }));

    const used: Budget = { script: 0, css: 0, font: 0, image: 0, total: 0 };
    for (const e of entries) {
      // Only what the site itself serves; third-party scripts load after the page on purpose
      if (new URL(e.url).origin !== new URL(page.url()).origin) continue;
      const kind = kindOf(e.url, e.initiatorType);
      if (kind !== "other") used[kind] += e.bytes;
      used.total += e.bytes;
    }

    const kb = (n: number) => `${Math.round(n / KB)} KB`;
    const report = (Object.keys(used) as (keyof Budget)[])
      .map((k) => `${k}: ${kb(used[k])} of ${kb(budget[k])}`)
      .join(", ");
    console.log(`${path}: ${report}`);
    for (const k of Object.keys(used) as (keyof Budget)[]) {
      expect.soft(used[k], `${path} ${k}: ${report}`).toBeLessThanOrEqual(budget[k]);
    }
  });
}
