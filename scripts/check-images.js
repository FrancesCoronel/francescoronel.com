#!/usr/bin/env node

/**
 * Checks that every image posts and data files reference actually loads:
 * - Featured images and images shown in content/posts/*.mdx
 * - Image fields (logo, image, ...) in content/*.json, except link-previews.json:
 *   its images are other sites' Open Graph images (some are signed URLs that
 *   expire), cached by scripts/refresh-link-previews.mts rather than chosen by us
 *
 * Local paths (/images/...) must exist in public/. Remote URLs (Vercel Blob,
 * Webflow CDN, ...) must answer 200 with an image content type, retried twice so one slow
 * host doesn't fail the run.
 *
 * Usage: node scripts/check-images.js
 * Exit code 1 if any image is missing (for CI use)
 */

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const contentDir = path.join(root, "content");
const IMAGE_URL = /(?:https?:\/\/[^\s"')<>\[\]]+|\/images\/[^\s"')<>\[\]]+)\.(?:png|jpe?g|gif|webp|svg|avif)(?:\?[^\s"')<>\[\]]*)?/gi;

// Known broken images in old posts, left as they are until the posts are
// edited. Remove an entry once its post is fixed. New breaks still fail.
const KNOWN_BROKEN = new Set([
  // A "!" before a link reads as an image
  "/blog/impact-leadership-communication-program#and-compare-those-to-the-videos-taken-from-day-2-of-training-what-a-difference",
  "https://francescoronel.com/2017/10/22/pwa-roadshow/",
  "https://ifttt.com/",
  // WordPress staging URL that now answers with an HTML page
  "https://atomic-temporary-176054289.wpcomstaging.com/0dd3cd0e-17f6-41a9-ac04-6164ce5cc519",
  // Squarespace removed these; no copy found
  "https://static1.squarespace.com/static/57752b91c534a5929ff9177d/t/57d6f14d59cc683d257687ef/1473704279091/?format=1500w",
  "https://static1.squarespace.com/static/57752b91c534a5929ff9177d/t/57894c6920099eb5a807d43b/1468615801024/?format=1500w",
  // A Hugo template example that renders as a real <img>
  "/assets/img/logos/logo-square.png",
  // Webflow URL with a space in it; the Blob copy right after it shows the photo
  "https://uploads-ssl.webflow.com/63b0b035359373d0cc473202/63b28f485808d340dc5b365b_PXL_20220726_200634774.",
]);

/** url -> files that use it */
const uses = new Map();
const add = (url, file) => {
  if (!uses.has(url)) uses.set(url, new Set());
  uses.get(url).add(path.relative(root, file));
};

const postsDir = path.join(contentDir, "posts");
// Only images a post shows (featured image, ![](...) and <img src>), not links to image files
const POST_IMAGE = /^featuredImage:\s*"?([^"\s]+)|!\[[^\]]*\]\(\s*<?([^)\s>]+)|<img[^>]+src=["']([^"']+)/gm;
for (const name of fs.readdirSync(postsDir).filter((f) => f.endsWith(".mdx"))) {
  const file = path.join(postsDir, name);
  const source = fs.readFileSync(file, "utf8").replace(/^```[\s\S]*?^```/gm, "");
  for (const m of source.matchAll(POST_IMAGE)) {
    const url = m[1] || m[2] || m[3];
    if (url.startsWith("http") || url.startsWith("/")) add(url, file);
  }
}

const SKIPPED_JSON = new Set(["link-previews.json"]);
for (const name of fs.readdirSync(contentDir).filter((f) => f.endsWith(".json") && !SKIPPED_JSON.has(f))) {
  const file = path.join(contentDir, name);
  for (const [url] of fs.readFileSync(file, "utf8").matchAll(IMAGE_URL)) add(url, file);
}

async function loads(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Range: "bytes=0-0", "User-Agent": "francescoronel.com image check" },
        redirect: "follow",
        signal: AbortSignal.timeout(15_000),
      });
      await res.body?.cancel();
      // A 200 HTML page (a CDN's fallback or error page) doesn't render as an image
      const type = res.headers.get("content-type") || "";
      if (res.ok) return type.startsWith("image/") ? true : `not an image (${type || "no content type"})`;
      if (res.status === 404 || res.status === 410) return `HTTP ${res.status}`;
      if (attempt === 2) return `HTTP ${res.status}`;
    } catch (err) {
      if (attempt === 2) return err.name === "TimeoutError" ? "timed out" : err.message;
    }
    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
  }
}

async function main() {
  const broken = [];
  const remote = [];

  for (const url of uses.keys()) {
    if (KNOWN_BROKEN.has(url)) continue;
    if (url.startsWith("/")) {
      const local = path.join(root, "public", decodeURIComponent(url.split("?")[0]));
      if (!fs.existsSync(local)) broken.push([url, "not in public/"]);
    } else {
      remote.push(url);
    }
  }

  const queue = [...remote];
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      for (let url = queue.shift(); url; url = queue.shift()) {
        const result = await loads(url);
        if (result !== true) broken.push([url, result]);
      }
    }),
  );

  console.log(`Checked ${uses.size} images (${remote.length} remote).`);
  if (broken.length === 0) return;

  console.log(`\n${broken.length} broken:\n`);
  for (const [url, why] of broken) {
    console.log(`::error::${url} (${why}) used in ${[...uses.get(url)].join(", ")}`);
  }
  process.exitCode = 1;
}

main();
