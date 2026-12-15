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

/** True when the file starts like an image (a page saved as .jpg doesn't render). */
function isImageFile(file) {
  const head = Buffer.alloc(16);
  const fd = fs.openSync(file, "r");
  fs.readSync(fd, head, 0, 16, 0);
  fs.closeSync(fd);
  const ascii = head.toString("latin1");
  return (
    head[0] === 0xff && head[1] === 0xd8 || // JPEG
    ascii.startsWith("\x89PNG") ||
    ascii.startsWith("GIF8") ||
    (ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP") ||
    ascii.slice(4, 12) === "ftypavif" ||
    /^\s*<(\?xml|svg)/i.test(fs.readFileSync(file, "utf8").slice(0, 200))
  );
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
    if (url.startsWith("/")) {
      const local = path.join(root, "public", decodeURIComponent(url.split("?")[0]));
      if (!fs.existsSync(local)) broken.push([url, "not in public/"]);
      else if (!isImageFile(local)) broken.push([url, "not an image file (a saved web page?)"]);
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
