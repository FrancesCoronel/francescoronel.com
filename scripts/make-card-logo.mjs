#!/usr/bin/env node
/**
 * Make a 16:9 card cover from a brand logo: the logo, in white (or near-black on light
 * brand colors), centered on the brand's own color with a soft gradient and a faint dot
 * grid. Logos and colors come from Simple Icons (simple-icons on npm, CC0 data).
 *
 *   npm run card:logo -- github typescript
 *
 * Writes public/images/card-logos/<slug>.jpg (1200x675). Point a post at it with
 * `cardImage: "/images/card-logos/<slug>.jpg"` (see Card Images in AGENTS.md). Slugs are
 * Simple Icons slugs: https://simpleicons.org
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import * as icons from "simple-icons";
import sharp from "sharp";

const OUT_DIR = path.join(process.cwd(), "public/images/card-logos");
const W = 1200;
const H = 675;
const LOGO = 270;

const rgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const luminance = (c) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export function cardLogoSvg(icon) {
  let base = rgb(icon.hex);
  // Black brands get a graphite base so the gradient still shows.
  if (luminance(base) < 0.01) base = [24, 25, 28];
  const light = luminance(base) > 0.35;
  const ink = light ? "#111214" : "#ffffff";
  const dot = light ? "rgba(0,0,0,0.10)" : "rgba(255,255,255,0.10)";
  const x = (W - LOGO) / 2;
  const y = (H - LOGO) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="g" cx="50%" cy="45%" r="75%">
      <stop offset="0" stop-color="${toHex(mix(base, [255, 255, 255], 0.12))}"/>
      <stop offset="1" stop-color="${toHex(mix(base, [0, 0, 0], 0.25))}"/>
    </radialGradient>
    <pattern id="d" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.3" fill="${dot}"/></pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect width="${W}" height="${H}" fill="url(#d)"/>
  <g transform="translate(${x} ${y}) scale(${LOGO / 24})"><path d="${icon.path}" fill="${ink}"/></g>
</svg>`;
}

async function main() {
  const slugs = process.argv.slice(2);
  if (!slugs.length) {
    console.error("Usage: npm run card:logo -- <simple-icons slug> [...]");
    process.exit(1);
  }
  mkdirSync(OUT_DIR, { recursive: true });
  const bySlug = new Map(Object.values(icons).map((icon) => [icon.slug, icon]));
  for (const slug of slugs) {
    const icon = bySlug.get(slug);
    if (!icon) {
      console.error(`No Simple Icons logo named "${slug}". Search https://simpleicons.org`);
      process.exitCode = 1;
      continue;
    }
    const file = path.join(OUT_DIR, `${slug}.jpg`);
    await sharp(Buffer.from(cardLogoSvg(icon))).jpeg({ quality: 86, mozjpeg: true }).toFile(file);
    console.log(`${icon.title} -> /images/card-logos/${slug}.jpg`);
  }
}

main();
