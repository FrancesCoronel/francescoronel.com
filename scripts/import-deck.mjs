#!/usr/bin/env node
/**
 * Turn a slide deck PDF into a talk page at /talks/<slug>.
 *
 * Works for any deck that can become a PDF: Keynote (File > Export To > PDF),
 * Google Slides (File > Download > PDF), and decks downloaded from Speaker
 * Deck, SlideShare or Scribd.
 *
 * Usage:
 *   npm run deck:import -- <deck.pdf> --slug <slug> --title "<title>" --date YYYY-MM-DD \
 *     [--event "<event>"] [--location "<city>"] [--post <post-slug>] [--original <url>] [--width 1600]
 *
 * Writes:
 *   public/images/talks/<slug>/01.webp, 02.webp, ... (one picture per page)
 *   content/talks/<slug>.mdx, with each slide's text under `slides:`
 *
 * Running it again on the same slug keeps the frontmatter you edited (title,
 * excerpt, notes) and replaces only the pictures and the extracted text.
 * On a branch push, upload-post-images.yml moves the pictures to Vercel Blob.
 *
 * Needs poppler (pdftoppm, pdftotext, pdfinfo).
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function parseArgs(argv) {
  const args = { width: 1600 };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const value = argv[++i];
      if (value === undefined) throw new Error(`${a} needs a value`);
      args[key] = key === "width" ? Number(value) : value;
    } else {
      positional.push(a);
    }
  }
  args.pdf = positional[0];
  return args;
}

/** Tidies pdftotext output for one page: no blank runs, no page-break characters. */
export function cleanSlideText(raw) {
  return raw
    .replace(/\f/g, "")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

/** A YAML scalar: plain text as a JSON-style quoted string, multi-line text as a `|-` block. */
function yamlValue(value, indent) {
  const str = String(value);
  if (!str.includes("\n")) return JSON.stringify(str);
  const pad = " ".repeat(indent);
  return `|-\n${str.split("\n").map((line) => (line ? pad + line : "")).join("\n")}`;
}

/**
 * Frontmatter for a talk, written by hand rather than with gray-matter's
 * js-yaml 3, which turns emoji into \U escapes that are hard to edit.
 */
export function talkFrontmatter(data) {
  const lines = ["---"];
  for (const [key, value] of Object.entries(data)) {
    if (key === "slides") continue;
    lines.push(`${key}: ${yamlValue(value, 2)}`);
  }
  lines.push("slides:");
  for (const slide of data.slides) {
    const entries = Object.entries(slide);
    entries.forEach(([key, value], i) => {
      lines.push(`${i === 0 ? "  - " : "    "}${key}: ${yamlValue(value, 6)}`);
    });
  }
  lines.push("---", "");
  return lines.join("\n");
}

function pageCount(pdf) {
  const info = execFileSync("pdfinfo", [pdf], { encoding: "utf8" });
  const match = /^Pages:\s+(\d+)/m.exec(info);
  if (!match) throw new Error(`Couldn't read the page count of ${pdf}`);
  return Number(match[1]);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.pdf || !args.slug || !args.title || !args.date) {
    console.error('Usage: npm run deck:import -- <deck.pdf> --slug <slug> --title "<title>" --date YYYY-MM-DD');
    process.exit(1);
  }
  if (!/^[a-z0-9-]+$/.test(args.slug)) throw new Error("--slug can only have lowercase letters, numbers and dashes");

  const pages = pageCount(args.pdf);
  const imageDir = path.join(ROOT, "public", "images", "talks", args.slug);
  const mdxPath = path.join(ROOT, "content", "talks", `${args.slug}.mdx`);
  fs.mkdirSync(imageDir, { recursive: true });
  fs.mkdirSync(path.dirname(mdxPath), { recursive: true });

  const existing = fs.existsSync(mdxPath) ? matter(fs.readFileSync(mdxPath, "utf8")) : null;
  const oldSlides = existing?.data.slides ?? [];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "deck-"));
  const pad = String(pages).length < 2 ? 2 : String(pages).length;

  const slides = [];
  try {
    for (let page = 1; page <= pages; page++) {
      const out = path.join(tmp, `p${page}`);
      execFileSync("pdftoppm", ["-f", String(page), "-l", String(page), "-singlefile", "-png", "-scale-to-x", String(args.width), "-scale-to-y", "-1", args.pdf, out]);
      const name = `${String(page).padStart(pad, "0")}.webp`;
      await sharp(`${out}.png`).webp({ quality: 82 }).toFile(path.join(imageDir, name));
      const text = cleanSlideText(execFileSync("pdftotext", ["-f", String(page), "-l", String(page), args.pdf, "-"], { encoding: "utf8" }));
      const notes = oldSlides[page - 1]?.notes;
      slides.push({ image: `/images/talks/${args.slug}/${name}`, ...(text ? { text } : {}), ...(notes ? { notes } : {}) });
      process.stdout.write(`\r${page}/${pages} slides`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  process.stdout.write("\n");

  const data = {
    title: args.title,
    date: args.date,
    ...(args.event ? { event: args.event } : {}),
    ...(args.location ? { location: args.location } : {}),
    ...(args.post ? { post: args.post } : {}),
    ...(args.original ? { originalUrl: args.original } : {}),
    ...(existing?.data ?? {}),
    slides,
  };
  const body = existing?.content.trim() ?? "";
  fs.writeFileSync(mdxPath, talkFrontmatter(data) + (body ? `\n${body}\n` : ""));
  console.log(`Wrote ${path.relative(ROOT, mdxPath)} and ${pages} pictures in ${path.relative(ROOT, imageDir)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
