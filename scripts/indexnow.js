#!/usr/bin/env node
/**
 * Tell IndexNow search engines (Bing, Yandex, Naver, Seznam, Yep) that pages
 * changed, so they recrawl them in minutes instead of waiting for the sitemap.
 * Bing's index also feeds DuckDuckGo, Copilot and ChatGPT search results.
 * Google doesn't use IndexNow; it reads the sitemap.
 *
 * The key is public by design: search engines check that
 * https://francescoronel.com/<key>.txt holds it, which proves the site sent the ping.
 *
 * Usage:
 *   node scripts/indexnow.js content/posts/a.mdx content/talks/b.mdx /about
 *   node scripts/indexnow.js content/posts/a.mdx --dry-run
 * Post and talk files become their page URLs; anything starting with "/" is used as is.
 * Waits for the first page to go live, since the push lands before Vercel deploys.
 */

const fs = require("fs");
const path = require("path");
const { SITE_URL } = require("./site-url");

// The key is the name of the one hex .txt file in public/ (read from there, so it
// isn't written out twice and secret scanners don't mistake it for an API key)
const KEY_FILE = fs
  .readdirSync(path.join(__dirname, "..", "public"))
  .find((name) => /^[0-9a-f]{32}\.txt$/.test(name));
if (!KEY_FILE) throw new Error("IndexNow key file missing from public/");
const KEY = KEY_FILE.replace(/\.txt$/, "");
const ENDPOINT = "https://api.indexnow.org/indexnow";
const LIVE_TIMEOUT_MS = 10 * 60 * 1000;
const LIVE_POLL_MS = 20 * 1000;

/** Turn a changed file or site path into the page URL it shows on, or null. */
function urlFor(item) {
  if (item.startsWith("/")) return SITE_URL + (item === "/" ? "" : item);
  const slug = path.basename(item).replace(/\.mdx?$/, "");
  if (/^content\/posts\/[^/]+\.mdx?$/.test(item)) return `${SITE_URL}/posts/${slug}`;
  if (/^content\/talks\/[^/]+\.mdx?$/.test(item)) return `${SITE_URL}/talks/${slug}`;
  return null;
}

function buildPayload(items) {
  const urlList = [...new Set(items.map(urlFor).filter(Boolean))];
  return {
    host: new URL(SITE_URL).host,
    key: KEY,
    keyLocation: `${SITE_URL}/${KEY}.txt`,
    urlList,
  };
}

async function waitUntilLive(url) {
  const deadline = Date.now() + LIVE_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { method: "HEAD", redirect: "follow" });
      if (res.ok) return true;
      console.log(`  ${url} returned ${res.status}, waiting for deploy…`);
    } catch (err) {
      console.log(`  ${url} not reachable (${err.message}), waiting for deploy…`);
    }
    await new Promise((r) => setTimeout(r, LIVE_POLL_MS));
  }
  return false;
}

async function main(argv) {
  const dryRun = argv.includes("--dry-run");
  const payload = buildPayload(argv.filter((a) => a !== "--dry-run"));
  if (payload.urlList.length === 0) {
    console.log("No page URLs to submit.");
    return;
  }
  console.log(`Submitting ${payload.urlList.length} URL(s):\n  ${payload.urlList.join("\n  ")}`);
  if (dryRun) return;

  // A deleted page 404s for good, which IndexNow also wants to hear about, so
  // only wait on the key file and the first page, and go ahead either way.
  await waitUntilLive(payload.keyLocation);
  await waitUntilLive(payload.urlList[0]);

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  // 200 = accepted, 202 = accepted while the key is checked
  if (res.status === 200 || res.status === 202) {
    console.log(`IndexNow answered ${res.status}.`);
    return;
  }
  throw new Error(`IndexNow answered ${res.status}: ${await res.text()}`);
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { KEY, buildPayload, urlFor };
