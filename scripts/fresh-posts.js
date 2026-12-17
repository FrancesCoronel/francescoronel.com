#!/usr/bin/env node
/**
 * Filter a list of newly added post files down to the ones that are actually
 * new, so cross-posting, the Slack note and the newsletter draft skip older
 * posts being imported into the archive.
 *
 * A post counts as new when its frontmatter `date` is no more than
 * MAX_AGE_DAYS before today (or it has no date). Run the workflow by hand to
 * share an older post anyway.
 *
 * Usage:
 *   node scripts/fresh-posts.js content/posts/a.mdx content/posts/b.mdx
 *   → prints the fresh paths, space separated; logs skipped ones to stderr
 */

const fs = require("fs");
const matter = require("gray-matter");

const MAX_AGE_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

/** True when a post dated `date` still counts as new on `now`. */
function isFresh(date, now = new Date()) {
  if (!date) return true;
  const published = date instanceof Date ? date : new Date(String(date));
  if (Number.isNaN(published.getTime())) return true;
  return now.getTime() - published.getTime() <= MAX_AGE_DAYS * DAY_MS;
}

function freshPosts(files, now = new Date()) {
  return files.filter((file) => {
    if (!fs.existsSync(file)) return false;
    const { data } = matter(fs.readFileSync(file, "utf8"));
    const fresh = isFresh(data.date, now);
    if (!fresh) console.error(`Skipping ${file}: dated ${String(data.date)}, older than ${MAX_AGE_DAYS} days`);
    return fresh;
  });
}

module.exports = { MAX_AGE_DAYS, isFresh, freshPosts };

if (require.main === module) {
  console.log(freshPosts(process.argv.slice(2)).join(" "));
}
