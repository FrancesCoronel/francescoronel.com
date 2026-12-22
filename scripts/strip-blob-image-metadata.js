#!/usr/bin/env node
/**
 * Find images already on Vercel Blob that still carry GPS coordinates, and
 * optionally replace them with copies that have the camera metadata removed.
 * PDFs are checked too (photos inside them with GPS, author and XMP fields),
 * but only reported, since they need re-exporting by hand.
 *
 * Images uploaded before scripts/upload-post-images.js started stripping
 * metadata went up byte for byte, so phone photos can still hold the location
 * they were taken at. Pages that render them through next/image get a
 * re-encoded copy without metadata, but the raw Blob URL (featured images,
 * social cards, the image itself) serves the original.
 *
 * Usage:
 *   node scripts/strip-blob-image-metadata.js           # report only
 *   node scripts/strip-blob-image-metadata.js --fix     # re-upload clean copies
 *
 * --fix overwrites each image at the same pathname, so every URL in posts and
 * content/*.json keeps working. Run by hand from the "Strip location from Blob
 * images" workflow, which has the token.
 *
 * Required env vars:
 *   BLOB_READ_WRITE_TOKEN: Vercel Blob read/write token for store_GZQhCZL3EhDy3Foa
 */

const { hasGps, stripImageMetadata } = require("./strip-image-metadata");

const CHECKED = /\.(jpe?g|png|webp)$/i;

/**
 * What a PDF gives away, without printing the values (CI logs are public):
 * photos inside it that still have GPS, and author or XMP fields.
 */
function pdfFindings(buf) {
  const notes = [];
  // Photos dropped into a deck are often embedded as the original JPEG bytes
  let at = buf.indexOf(Buffer.from([0xff, 0xd8, 0xff]));
  while (at !== -1) {
    if (hasGps(buf.subarray(at))) {
      notes.push("embedded photo with GPS");
      break;
    }
    at = buf.indexOf(Buffer.from([0xff, 0xd8, 0xff]), at + 3);
  }
  const raw = buf.toString("latin1");
  if (!notes.length && raw.includes("GPSLatitude")) notes.push("GPS in XMP");
  if (/\/Author\s*(\(\s*[^)\s]|<\s*[0-9a-f]{4})/i.test(raw)) notes.push("author field");
  if (raw.includes("<x:xmpmeta")) notes.push("XMP metadata");
  return notes;
}

async function* allBlobs(token) {
  const { list } = require("@vercel/blob");
  let cursor;
  do {
    const page = await list({ cursor, limit: 1000, token });
    yield* page.blobs;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
}

async function main() {
  const fix = process.argv.includes("--fix");
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    console.error("Error: BLOB_READ_WRITE_TOKEN is not set.");
    process.exit(1);
  }
  const { put } = require("@vercel/blob");

  let checked = 0;
  let failed = 0;
  const withGps = [];
  const pdfs = [];

  for await (const blob of allBlobs(token)) {
    const isPdf = /\.pdf$/i.test(blob.pathname);
    if (!CHECKED.test(blob.pathname) && !isPdf) continue;
    checked++;
    let buf;
    try {
      const res = await fetch(blob.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      buf = Buffer.from(await res.arrayBuffer());
    } catch (err) {
      failed++;
      console.warn(`Skipped ${blob.pathname}: ${err.message}`);
      continue;
    }
    if (isPdf) {
      // Report only: rewriting PDFs safely needs a PDF tool, so fix these by hand
      const notes = pdfFindings(buf);
      if (notes.length) {
        pdfs.push(blob.pathname);
        console.log(`PDF: ${blob.pathname} (${notes.join(", ")})`);
      }
      continue;
    }
    if (!hasGps(buf)) continue;
    withGps.push(blob.pathname);

    if (!fix) {
      console.log(`GPS: ${blob.pathname}`);
      continue;
    }
    const { buffer, changed } = stripImageMetadata(buf);
    if (!changed || hasGps(buffer)) {
      failed++;
      console.warn(`Could not clean ${blob.pathname}`);
      continue;
    }
    await put(blob.pathname, buffer, {
      access: "public",
      contentType: blob.contentType,
      addRandomSuffix: false,
      allowOverwrite: true,
      token,
    });
    console.log(`Cleaned: ${blob.pathname}`);
  }

  console.log(
    `\nChecked ${checked} images and PDFs. ${withGps.length} had GPS${fix ? " and were replaced" : ""}.` +
      (failed ? ` ${failed} skipped or failed.` : "")
  );
  if (!fix && withGps.length) console.log("Run again with --fix to replace them.");
  if (pdfs.length) {
    console.log(
      `${pdfs.length} PDFs carry metadata worth a look. Re-export them without it ` +
        "(or run them through a metadata remover) and upload the clean copy to the same path."
    );
  }
  if (failed) process.exitCode = 1;
}

module.exports = { pdfFindings };

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
