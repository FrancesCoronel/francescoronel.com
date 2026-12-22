#!/usr/bin/env node
// Keeps the repo docs honest. Run with `npm run docs:check` (CI runs it in the
// `ci` job, so it also runs on docs-only PRs).
//
// For README.md, AGENTS.md and .github/CONTRIBUTING.md it checks that:
// - every `npm run <script>` names a script in package.json
// - every relative Markdown link points at a file or folder that exists
// - every backticked repo path (`lib/content.ts`, `e2e/`) exists
//
// README.md must also stay evergreen: no hardcoded framework versions or
// content counts, which go stale the week after they're written. Point at
// package.json or the source file instead.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = ["README.md", "AGENTS.md", ".github/CONTRIBUTING.md"];

// Folders a backticked path has to start with for it to be checked. Anything
// else in backticks (`/posts/<slug>`, `npm ci`, env var names) is left alone.
const PATH_ROOTS = [
  "app/", "components/", "lib/", "content/", "scripts/", "e2e/", "test/",
  "types/", "public/", "design-tokens/", ".github/", ".claude/", ".storybook/",
];

// Version numbers and counts that drift. Only README.md is held to this.
const STALE_PATTERNS = [
  { re: /\b(Next\.js|React|Tailwind(?: CSS)?|Node(?:\.js)?|TypeScript|Storybook|Playwright|Vitest)\s+v?\d+/g, why: "a hardcoded version (package.json is the source of truth)" },
  { re: /~?\b\d[\d,]*\+?\s+(?:blog\s+)?(?:posts|pages|redirects|tests|testimonials|organizations)\b/gi, why: "a hardcoded count" },
];

/** Strips fenced code blocks so example commands and output aren't checked as prose. */
function withoutFences(text) {
  return text.replace(/^```[\s\S]*?^```/gm, (block) => block.replace(/[^\n]/g, " "));
}

/** 1-based line number of an index in text. */
function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

export function checkDoc(file, text, { scripts, exists }) {
  const problems = [];
  const report = (index, message) => problems.push(`${file}:${lineOf(text, index)} ${message}`);
  const dir = path.posix.dirname(file);

  // npm run <script>, in prose and in code blocks alike
  for (const m of text.matchAll(/npm run ([\w:.-]+)/g)) {
    if (!scripts.has(m[1])) report(m.index, `\`npm run ${m[1]}\` is not a script in package.json`);
  }

  const prose = withoutFences(text);

  // Relative links: [text](path) and [text](path#anchor)
  for (const m of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1];
    if (/^([a-z]+:|#|\/)/i.test(target)) continue; // URLs, anchors, site paths
    const clean = decodeURI(target.split("#")[0]);
    if (!clean) continue;
    const resolved = path.posix.normalize(path.posix.join(dir, clean));
    if (!exists(resolved)) report(m.index, `link to \`${target}\` points at a missing file`);
  }

  // Backticked repo paths
  for (const m of prose.matchAll(/`([^`\s]+)`/g)) {
    const p = m[1].replace(/[.,:;]$/, "");
    if (!PATH_ROOTS.some((r) => p.startsWith(r))) continue;
    if (/[<>*{}$]/.test(p)) continue; // placeholders and globs
    if (!exists(p.replace(/\/$/, ""))) report(m.index, `\`${p}\` does not exist`);
  }

  if (file === "README.md") {
    for (const { re, why } of STALE_PATTERNS) {
      for (const m of prose.matchAll(re)) report(m.index, `"${m[0].trim()}" is ${why}`);
    }
  }

  return problems;
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const scripts = new Set(Object.keys(pkg.scripts ?? {}));
  const exists = (p) => fs.existsSync(path.join(root, p));

  const problems = DOCS.flatMap((file) =>
    checkDoc(file, fs.readFileSync(path.join(root, file), "utf8"), { scripts, exists }),
  );

  if (problems.length) {
    console.error(`Docs are out of date (${problems.length}):\n`);
    for (const p of problems) console.error(`  ${p}`);
    console.error("\nFix the doc, or the code it describes. See scripts/check-docs.mjs.");
    process.exit(1);
  }
  console.log(`Docs check passed: ${DOCS.join(", ")}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
