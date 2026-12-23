#!/usr/bin/env node
/**
 * Move new post images from public/images/ to Vercel Blob.
 *
 * Lets Claude Code (or anyone without a local Blob token, like a phone
 * session) add images to a post by committing them under public/images/.
 * The upload-post-images workflow runs this on the branch, then commits the
 * result.
 *
 * Usage:
 *   node scripts/upload-post-images.js [--base origin/main] [--dry-run]
 *
 * Required env vars (not needed with --dry-run):
 *   SOCIAL_UPLOAD_TOKEN: the site's upload token. Images go through the site's
 *   /api/social-upload route, which talks to Blob itself, so CI never holds a
 *   Blob read-write token
 *
 * The script:
 *   1. Finds image files added under public/images/ since --base
 *   2. Keeps the ones referenced by a post in content/posts/ or a talk in content/talks/
 *   3. Uploads each to Blob through the site, keeping its folder
 *      (public/images/speaking/a.jpg -> speaking/a-<suffix>.jpg; images at the
 *      top of public/images/ go to static/), with GPS and other camera metadata
 *      stripped first (scripts/strip-image-metadata.js)
 *   4. Swaps "/images/..." for the Blob URL in every post that references it
 *   5. Deletes the local copy once nothing else in the repo points at it
 */

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { stripImageMetadata } = require("./strip-image-metadata");
const { SITE_URL } = require("./site-url");

const ROOT = path.resolve(__dirname, "..");
// Posts, and talk decks (scripts/import-deck.mjs writes their slide pictures)
const CONTENT_DIRS = [path.join(ROOT, "content", "posts"), path.join(ROOT, "content", "talks")];
const IMAGE_EXT = /\.(jpe?g|png|gif|webp|avif|svg)$/i;
// The upload route takes PNG, JPEG, GIF and WebP up to 4 MB (Vercel's request
// body limit is 4.5 MB)
const UPLOADABLE = /\.(jpe?g|png|gif|webp)$/i;
const MAX_BYTES = 4 * 1024 * 1024;
const UPLOAD_URL = `${SITE_URL}/api/social-upload`;
// Places outside the posts that may point at a public/images file
const OTHER_REF_DIRS = ["app", "components", "lib", "content", "public"];

function git(...args) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
}

function parseArgs(argv) {
  const args = { base: "origin/main", dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--dry-run") args.dryRun = true;
    else if (argv[i] === "--base") args.base = argv[++i];
  }
  return args;
}

function addedImages(base) {
  const out = git("diff", "--name-only", "--diff-filter=A", `${base}...HEAD`, "--", "public/images");
  return out
    .split("\n")
    .filter((f) => f && IMAGE_EXT.test(f) && fs.existsSync(path.join(ROOT, f)));
}

function postFiles() {
  return CONTENT_DIRS.filter((dir) => fs.existsSync(dir)).flatMap((dir) =>
    fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".mdx"))
      .map((f) => path.join(dir, f))
  );
}

// "/images/speaking/a.jpeg" only when followed by a quote, ) or whitespace,
// so "/images/a.jpeg" never matches inside "/images/a.jpeg.bak"
function refPattern(publicPath) {
  const escaped = publicPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${escaped}(?=["')\\s]|$)`, "g");
}

function stillReferenced(publicPath) {
  try {
    execFileSync(
      "git",
      ["grep", "-q", "-F", publicPath, "--", ...OTHER_REF_DIRS, ":!public/images"],
      { cwd: ROOT, stdio: "ignore" }
    );
    return true;
  } catch {
    return false; // git grep exits 1 when nothing matches
  }
}

// Phone photos carry EXIF with the GPS spot they were taken at, and Blob URLs
// are public, so strip camera metadata before anything leaves the repo
function cleanImage(file) {
  const { buffer, changed, supported } = stripImageMetadata(fs.readFileSync(path.join(ROOT, file)));
  // GIF and SVG carry no camera metadata. AVIF (and HEIC saved as .avif) can,
  // and the stripper can't clean it, so refuse rather than publish it as is
  if (!supported && /\.avif$/i.test(file)) {
    throw new Error(`${file}: can't strip metadata from AVIF. Convert it to JPEG or WebP first.`);
  }
  if (changed) console.log(`${file}: removed camera metadata`);
  return buffer;
}

// "speaking/Team Photo.jpg" -> { folder: "speaking", name: "Team Photo" }.
// Folder names are lowercased to what the route accepts
function splitBlobPath(blobPath) {
  const parts = blobPath.split("/");
  const file = parts.pop();
  const folder = parts
    .map((p) => p.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, ""))
    .filter(Boolean)
    .slice(0, 3)
    .join("/");
  return { folder: folder || "static", name: file.replace(/\.[^.]+$/, "") };
}

async function upload(file, blobPath) {
  if (!UPLOADABLE.test(file)) {
    throw new Error(`${file}: only PNG, JPEG, GIF and WebP can be uploaded. Convert it first.`);
  }
  const bytes = cleanImage(file);
  if (bytes.length > MAX_BYTES) {
    throw new Error(`${file}: ${(bytes.length / 1048576).toFixed(1)} MB is over the 4 MB upload limit. Resize it first.`);
  }
  const { folder, name } = splitBlobPath(blobPath);
  const url = `${UPLOAD_URL}?${new URLSearchParams({ folder, name })}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "x-upload-token": process.env.SOCIAL_UPLOAD_TOKEN },
    body: bytes,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.url) {
    throw new Error(`${file}: upload failed (${res.status} ${body.error || res.statusText})`);
  }
  return body.url;
}

async function main() {
  const { base, dryRun } = parseArgs(process.argv.slice(2));
  if (!dryRun && !process.env.SOCIAL_UPLOAD_TOKEN) {
    console.error("Error: SOCIAL_UPLOAD_TOKEN is not set.");
    process.exit(1);
  }

  const posts = postFiles().map((file) => ({ file, text: fs.readFileSync(file, "utf8") }));
  const moved = [];

  for (const file of addedImages(base)) {
    const publicPath = "/" + path.relative(path.join(ROOT, "public"), path.join(ROOT, file)).split(path.sep).join("/");
    const users = posts.filter((p) => refPattern(publicPath).test(p.text));
    if (users.length === 0) continue;

    const blobPath = publicPath.replace(/^\/images\//, "");
    const url = dryRun ? `https://blob.example/${blobPath}` : await upload(file, blobPath);

    for (const post of users) {
      post.text = post.text.replace(refPattern(publicPath), url);
      post.changed = true;
    }
    moved.push({ file, publicPath, url, posts: users.map((p) => path.relative(ROOT, p.file)) });
  }

  if (moved.length === 0) {
    console.log("No new post images to move.");
    return;
  }

  for (const post of posts) {
    if (post.changed && !dryRun) fs.writeFileSync(post.file, post.text);
  }

  for (const item of moved) {
    item.deleted = !dryRun && !stillReferenced(item.publicPath);
    if (item.deleted) git("rm", "-q", item.file);
    console.log(`${item.file} -> ${item.url} (${item.posts.join(", ")})${item.deleted ? ", local copy removed" : ""}`);
  }
}

module.exports = { splitBlobPath };

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
