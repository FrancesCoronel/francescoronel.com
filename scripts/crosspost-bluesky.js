#!/usr/bin/env node
/**
 * Post a new blog post to Bluesky as a link card.
 *
 * Usage:
 *   node scripts/crosspost-bluesky.js content/posts/my-post.mdx
 *   node scripts/crosspost-bluesky.js content/posts/my-post.mdx --dry-run
 *
 * Required env vars:
 *   BLUESKY_HANDLE        — e.g. francescoronel.bsky.social
 *   BLUESKY_APP_PASSWORD  — an app password (bsky.app → Settings → Privacy and
 *                           security → App passwords), never the account password
 *
 * The script:
 *   1. Reads frontmatter (title, excerpt, slug, featuredImage, social, crosspost)
 *   2. Waits until the post URL is live (Vercel deploys after the push)
 *   3. Uploads the featured image as the card's thumbnail (skipped if too big)
 *   4. Posts the intro text plus the full post URL, with a link card
 *
 * The post links the full francescoronel.com/posts/<slug> URL, so the
 * "Join the Conversation" section under the blog post finds this thread and
 * shows its replies (see lib/discussion.ts).
 *
 * Frontmatter controls:
 *   social: "Custom intro text"  — used instead of the excerpt
 *   crosspost: false             — skip this post entirely
 */

const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const { absoluteUrl } = require("./site-url");

/** The canonical origin (www redirects here), so links skip a redirect */
const ORIGIN = "https://francescoronel.com";

const PDS = "https://bsky.social/xrpc";
/** Bluesky counts graphemes; staying under 300 characters keeps every post valid */
const MAX_CHARS = 300;
/** Bluesky rejects blobs over 1,000,000 bytes */
const MAX_THUMB_BYTES = 1_000_000;
const LIVE_TIMEOUT_MS = 15 * 60 * 1000;
const LIVE_POLL_MS = 30 * 1000;

function truncate(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : cut.length).trimEnd()}…`;
}

/**
 * The post text (intro, a blank line, then the URL) and the link facet that
 * makes the URL clickable. Facets index UTF-8 bytes, not characters.
 */
function buildPost({ title, intro, url }) {
  const tail = `\n\n${url}`;
  const lead = truncate((intro || title).trim(), MAX_CHARS - tail.length);
  const text = `${lead}${tail}`;
  const bytes = (s) => Buffer.byteLength(s, "utf8");
  const byteStart = bytes(`${lead}\n\n`);
  return {
    text,
    facets: [
      {
        index: { byteStart, byteEnd: byteStart + bytes(url) },
        features: [{ $type: "app.bsky.richtext.facet#link", uri: url }],
      },
    ],
  };
}

/**
 * Where to fetch the card image from. Next's image optimizer shrinks it to a
 * card-sized file, which keeps it under Bluesky's 1 MB blob limit.
 */
function thumbnailSources(featuredImage) {
  const original = absoluteUrl(typeof featuredImage === "string" ? featuredImage.trim() : "");
  if (!original) return [];
  const optimized = `${ORIGIN}/_next/image?url=${encodeURIComponent(
    featuredImage.startsWith("/") ? featuredImage : original
  )}&w=1200&q=70`;
  return [optimized, original];
}

async function xrpc(method, { token, body, contentType = "application/json" } = {}) {
  const res = await fetch(`${PDS}/${method}`, {
    method: "POST",
    headers: {
      "Content-Type": contentType,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: contentType === "application/json" ? JSON.stringify(body) : body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} failed (${res.status}): ${data.message || data.error || "no details"}`);
  return data;
}

async function uploadThumbnail(token, featuredImage) {
  for (const src of thumbnailSources(featuredImage)) {
    try {
      const res = await fetch(src, { headers: { Accept: "image/jpeg,image/png" } });
      const type = res.headers.get("content-type") || "";
      if (!res.ok || !type.startsWith("image/")) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > MAX_THUMB_BYTES) {
        console.log(`  ${src} is ${buf.length} bytes, too big for a card image`);
        continue;
      }
      const { blob } = await xrpc("com.atproto.repo.uploadBlob", { token, body: buf, contentType: type });
      return blob;
    } catch (err) {
      console.log(`  Couldn't use ${src} as the card image: ${err.message}`);
    }
  }
  return undefined;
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

async function crosspost(filePath, { dryRun }) {
  const { data } = matter(fs.readFileSync(filePath, "utf8"));
  if (data.crosspost === false) {
    console.log(`Skipping ${filePath} (crosspost: false)`);
    return;
  }
  if (data.draft) {
    console.log(`Skipping ${filePath} (draft)`);
    return;
  }

  const slug = data.slug || path.basename(filePath, ".mdx");
  const url = `${ORIGIN}/posts/${slug}`;
  const intro = typeof data.social === "string" && data.social.trim() ? data.social : data.excerpt;
  const { text, facets } = buildPost({ title: data.title, intro, url });

  if (dryRun) {
    console.log(`Would post to Bluesky:\n${text}\n\nCard: ${data.title}\nImage: ${thumbnailSources(data.featuredImage)[0] || "none"}`);
    return;
  }

  const handle = process.env.BLUESKY_HANDLE;
  const password = process.env.BLUESKY_APP_PASSWORD;
  if (!handle || !password) {
    console.error("BLUESKY_HANDLE and BLUESKY_APP_PASSWORD are required");
    process.exit(1);
  }

  if (!(await waitUntilLive(url))) {
    console.error(`✗ ${url} never went live; nothing posted`);
    process.exit(1);
  }

  const session = await xrpc("com.atproto.server.createSession", { body: { identifier: handle, password } });
  const thumb = await uploadThumbnail(session.accessJwt, data.featuredImage);

  const record = {
    $type: "app.bsky.feed.post",
    text,
    facets,
    createdAt: new Date().toISOString(),
    langs: ["en"],
    embed: {
      $type: "app.bsky.embed.external",
      external: {
        uri: url,
        title: data.title,
        description: data.excerpt || "",
        ...(thumb ? { thumb } : {}),
      },
    },
  };
  const res = await xrpc("com.atproto.repo.createRecord", {
    token: session.accessJwt,
    body: { repo: session.did, collection: "app.bsky.feed.post", record },
  });
  const rkey = res.uri.split("/").pop();
  console.log(`✓ Posted to Bluesky: https://bsky.app/profile/${session.handle || handle}/post/${rkey}`);
}

module.exports = { MAX_CHARS, buildPost, crosspost, thumbnailSources };

if (require.main === module) {
  const args = process.argv.slice(2);
  const filePath = args.find((a) => !a.startsWith("--"));
  if (!filePath) {
    console.error("Usage: node scripts/crosspost-bluesky.js <path-to-post.mdx> [--dry-run]");
    process.exit(1);
  }
  crosspost(filePath, { dryRun: args.includes("--dry-run") }).catch((err) => {
    console.error(`✗ ${err.message}`);
    process.exit(1);
  });
}
