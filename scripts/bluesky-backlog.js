#!/usr/bin/env node
/**
 * Share older posts on Bluesky one at a time, so a batch of imported archive
 * posts goes out spaced over days instead of in a burst.
 *
 * New posts go to Bluesky straight away (crosspost.yml). Posts added to the
 * repo with an older `date` (see fresh-posts.js) are skipped there and wait
 * here instead. Each run (bluesky-backlog.yml, on a schedule) posts the
 * earliest-added one that isn't on Bluesky yet.
 *
 * Usage:
 *   node scripts/bluesky-backlog.js            # post the next one
 *   node scripts/bluesky-backlog.js --dry-run  # list the queue, post nothing
 *
 * A post leaves the queue once Frances's Bluesky feed links it, it has
 * `crosspost: false` or a `bluesky:` URL in frontmatter, or it is a draft.
 */

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const matter = require("gray-matter");
const { isFresh } = require("./fresh-posts");

/**
 * Only posts added from this day on join the queue. The ~700 archive posts
 * migrated before it stay off Bluesky.
 */
const BACKLOG_START = "2026-12-15";
/** How much of Frances's own feed to check for posts already shared */
const FEED_PAGES = 10;
const APPVIEW = "https://public.api.bsky.app/xrpc";

/** Post files added to the repo since BACKLOG_START, earliest added first. */
function addedPosts() {
  const out = execFileSync(
    "git",
    ["log", "--reverse", "--diff-filter=A", `--since=${BACKLOG_START}`, "--name-only", "--format=", "--", "content/posts/*.mdx"],
    { encoding: "utf8" }
  );
  const seen = new Set();
  return out
    .split("\n")
    .map((l) => l.trim())
    .filter((f) => f && !seen.has(f) && seen.add(f) && fs.existsSync(f));
}

function slugOf(file, data) {
  return data.slug || path.basename(file, ".mdx");
}

/** Older posts waiting for Bluesky, before checking what's already been shared. */
function candidates(files, now = new Date()) {
  return files.filter((file) => {
    const { data } = matter(fs.readFileSync(file, "utf8"));
    if (data.crosspost === false || data.draft || data.bluesky) return false;
    return !isFresh(data.date, now);
  });
}

/** Every post URL Frances's recent Bluesky posts link to, as one searchable string. */
async function sharedLinks(handle) {
  const parts = [];
  let cursor;
  for (let page = 0; page < FEED_PAGES; page++) {
    const params = new URLSearchParams({ actor: handle, limit: "100", filter: "posts_no_replies" });
    if (cursor) params.set("cursor", cursor);
    const res = await fetch(`${APPVIEW}/app.bsky.feed.getAuthorFeed?${params}`);
    if (!res.ok) throw new Error(`getAuthorFeed failed (${res.status})`);
    const { feed = [], cursor: next } = await res.json();
    for (const { post } of feed) {
      const record = post.record || {};
      parts.push(record.text || "", post.embed?.external?.uri || "", record.embed?.external?.uri || "");
      for (const facet of record.facets || []) for (const f of facet.features || []) parts.push(f.uri || "");
    }
    if (!next || feed.length === 0) break;
    cursor = next;
  }
  return parts.join("\n");
}

function alreadyShared(slug, links) {
  return new RegExp(`/posts/${slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`).test(links);
}

async function main({ dryRun }) {
  const handle = process.env.BLUESKY_HANDLE || "francescoronel.bsky.social";
  const links = await sharedLinks(handle);
  const queue = candidates(addedPosts()).filter((file) => {
    const { data } = matter(fs.readFileSync(file, "utf8"));
    return !alreadyShared(slugOf(file, data), links);
  });

  if (queue.length === 0) {
    console.log("Bluesky backlog is empty");
    return;
  }
  console.log(`${queue.length} older post(s) waiting for Bluesky:\n  ${queue.join("\n  ")}`);
  if (dryRun) return;

  const { crosspost } = require("./crosspost-bluesky");
  console.log(`→ Posting ${queue[0]}`);
  await crosspost(queue[0], { dryRun: false });
}

module.exports = { alreadyShared, candidates };

if (require.main === module) {
  main({ dryRun: process.argv.includes("--dry-run") }).catch((err) => {
    console.error(`✗ ${err.message}`);
    process.exit(1);
  });
}
