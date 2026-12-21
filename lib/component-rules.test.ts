import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Rules for components in components/, checked from the source:
 *
 * 1. Every component has a Storybook story: a *.stories.tsx file somewhere in
 *    the repo imports it. Put the story next to the component and add a story
 *    with `globals: { darkMode: "dark" }` so it can be checked in dark mode.
 * 2. Every color works in dark mode. A raw palette class (bg-white,
 *    text-navy-900, border-horchata-200, ...) needs a dark: class for the same
 *    property in the same class string. Semantic tokens (bg-surface-raised,
 *    text-ink, text-ink-muted, border-line, text-brand, bg-brand-fill,
 *    text-on-brand, success/info/warning/danger) flip on their own and pass.
 *    White or black text on a filled background (a bg-* class in the same
 *    string) passes too, and so does a see-through black scrim (bg-black/50).
 *
 * Components that predate these rules are listed below. The lists only
 * get shorter: when you add a story or fix a component's dark colors, take it off
 * its list, and the test fails if you forget.
 */

const ROOT = path.resolve(__dirname, "..");

/** Components with no story yet (2026-12-17). Don't add to this list. */
const NO_STORY_YET = new Set<string>([
  "components/layout/analytics-events.tsx",
  "components/layout/analytics.tsx",
  "components/layout/json-ld.tsx",
  "components/layout/theme-provider.tsx",
  "components/mdx/card-list.tsx",
  "components/mdx/code-block.tsx",
  "components/mdx/mdx-components.tsx",
  "components/og/share-card.tsx",
  "components/sections/ai-work.tsx",
  "components/sections/featured-projects.tsx",
  "components/sections/life-section.tsx",
  "components/sections/press-section.tsx",
  "components/talks/slide-layouts.tsx",
  "components/ui/back-to-top.tsx",
  "components/ui/blog-list-client.tsx",
  "components/ui/cal-embed.tsx",
  "components/ui/client-only-text.tsx",
  "components/ui/contact-form.tsx",
  "components/ui/copy-code-button.tsx",
  "components/ui/easter-eggs.tsx",
  "components/ui/egg-button.tsx",
  "components/ui/eggs/alpaca-trot.tsx",
  "components/ui/eggs/concord-scene.tsx",
  "components/ui/eggs/egg-status.tsx",
  "components/ui/eggs/emoji-card.tsx",
  "components/ui/eggs/hola-greeting.tsx",
  "components/ui/eggs/memoji-moods.tsx",
  "components/ui/eggs/orange-tree.tsx",
  "components/ui/eggs/pup-hello.tsx",
  "components/ui/eggs/pups-peek.tsx",
  "components/ui/eggs/scuba-bubbles.tsx",
  "components/ui/eggs/sky-clock.tsx",
  "components/ui/emoji-tile.tsx",
  "components/ui/invite-form.tsx",
  "components/ui/link-preview.tsx",
  "components/ui/logo-image.tsx",
  "components/ui/mentoring-sessions-feed.tsx",
  "components/ui/org-grid-client.tsx",
  "components/ui/pagefind-search.tsx",
  "components/ui/pagination-nav.tsx",
  "components/ui/peru-confetti.tsx",
  "components/ui/post-discussion.tsx",
  "components/ui/posts-list-client.tsx",
  "components/ui/presenter-view.tsx",
  "components/ui/reading-progress.tsx",
  "components/ui/right-now.tsx",
  "components/ui/search-modal.tsx",
  "components/ui/section-jump-nav.tsx",
  "components/ui/sessions-table.tsx",
  "components/ui/show-more.tsx",
  "components/ui/skill-icon.tsx",
  "components/ui/slide-viewer.tsx",
  "components/ui/speaking-list-client.tsx",
  "components/ui/table-of-contents.tsx",
  "components/ui/testimonials-list-client.tsx",
  "components/ui/track-not-found.tsx",
  "components/ui/track-post-read.tsx",
  "components/ui/upcoming-events.tsx",
  "components/ui/zoomable-image.tsx",
]);

/** Components with raw colors that have no dark: pair (2026-12-17). Don't add to this list. */
const NO_DARK_PAIR_YET = new Set<string>([
  "components/mdx/mdx-components.tsx",
  "components/sections/newsletter-cta.tsx",
  "components/talks/slide-layouts.tsx",
  "components/ui/lightbox.tsx",
  "components/ui/link-preview.tsx",
  "components/ui/newsletter-form.tsx",
  "components/ui/pagefind-search.tsx",
  "components/ui/posts-list-client.tsx",
  "components/ui/presenter-view.tsx",
  "components/ui/projects-grid-client.tsx",
  "components/ui/search-modal.tsx",
  "components/ui/slide-viewer.tsx",
  "components/ui/speaking-list-client.tsx",
  "components/ui/zoomable-image.tsx",
]);

function files(dir: string, keep: (name: string) => boolean): string[] {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : files(rel, keep);
    return keep(entry.name) ? [rel] : [];
  });
}

const componentFiles = () =>
  files("components", (n) => n.endsWith(".tsx") && !/\.(test|stories)\.tsx$/.test(n)).sort();

const storyFiles = () =>
  ["components", "app", ".storybook"]
    .filter((d) => fs.existsSync(path.join(ROOT, d)))
    .flatMap((d) => files(d, (n) => n.endsWith(".stories.tsx")));

/** Component files some story imports */
function storiedComponents(): Set<string> {
  const covered = new Set<string>();
  for (const story of storyFiles()) {
    const src = fs.readFileSync(path.join(ROOT, story), "utf8");
    for (const m of src.matchAll(/from\s+["']([^"']+)["']/g)) {
      const spec = m[1];
      let target: string;
      if (spec.startsWith("@/")) target = spec.slice(2);
      else if (spec.startsWith(".")) target = path.posix.join(path.posix.dirname(story), spec);
      else continue;
      covered.add(target.replace(/\.tsx?$/, "") + ".tsx");
      covered.add(path.posix.join(target, "index.tsx"));
    }
  }
  return covered;
}

const COLOR =
  "(?:white|black|(?:navy|horchata|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d{2,3})";
const PROPS = "bg|text|border(?:-[trblxy])?|ring|outline|fill|stroke|divide|decoration|from|via|to|shadow|placeholder|caret|accent";
const RAW = new RegExp(`^(?:[a-z0-9-]+:)*(${PROPS})-${COLOR}(?:\\/\\d+)?$`);

/** Raw color classes in one class string that have no dark: class for the same property */
function unpairedColors(classString: string): string[] {
  const classes = classString.split(/\s+/).filter(Boolean);
  const darkProps = new Set(
    classes
      .filter((c) => c.split(":").includes("dark"))
      .map((c) => c.split(":").pop()!.match(new RegExp(`^(${PROPS})-`))?.[1])
      .filter(Boolean),
  );
  const hasBg = classes.some((c) => /^bg-/.test(c.split(":").pop()!));
  return classes.filter((c) => {
    if (c.split(":").includes("dark")) return false;
    const m = c.match(RAW);
    if (!m) return false;
    if (/^text-(white|black)(\/\d+)?$/.test(c.split(":").pop()!) && hasBg) return false;
    // A see-through black scrim behind a dialog dims the page in both themes
    if (/^bg-black\/\d+$/.test(c.split(":").pop()!)) return false;
    return !darkProps.has(m[1]);
  });
}

/** Every string literal in a source file that looks like a class list */
function classStrings(src: string): string[] {
  return [...src.matchAll(/"([^"\n]*)"|'([^'\n]*)'|`([^`]*)`/g)]
    .map((m) => m[1] ?? m[2] ?? m[3])
    .filter((s) => /\b(bg|text|border)-/.test(s));
}

describe("component rules", () => {
  const components = componentFiles();
  const storied = storiedComponents();

  it("gives every new component a Storybook story", () => {
    const missing = components.filter((f) => !storied.has(f) && !NO_STORY_YET.has(f));
    expect(missing, "Add a <name>.stories.tsx next to these components, with a dark mode story").toEqual([]);
  });

  it("keeps the no-story list current", () => {
    const stale = [...NO_STORY_YET].filter((f) => !components.includes(f) || storied.has(f));
    expect(stale, "These now have a story or are gone: remove them from NO_STORY_YET").toEqual([]);
  });

  it("makes every new component's colors work in dark mode", () => {
    const problems = components
      .filter((f) => !NO_DARK_PAIR_YET.has(f))
      .flatMap((f) =>
        classStrings(fs.readFileSync(path.join(ROOT, f), "utf8")).flatMap((s) =>
          unpairedColors(s).map((c) => `${f}: ${c}`),
        ),
      );
    expect(
      problems,
      "Use a semantic token (bg-surface-raised, text-ink, text-ink-muted, border-line, text-brand) or add a dark: class for the same property",
    ).toEqual([]);
  });

  it("keeps the dark mode list current", () => {
    const stale = [...NO_DARK_PAIR_YET].filter(
      (f) =>
        !components.includes(f) ||
        classStrings(fs.readFileSync(path.join(ROOT, f), "utf8")).every((s) => unpairedColors(s).length === 0),
    );
    expect(stale, "These now pass or are gone: remove them from NO_DARK_PAIR_YET").toEqual([]);
  });

  it("flags raw colors without a dark pair", () => {
    expect(unpairedColors("bg-white text-navy-900")).toEqual(["bg-white", "text-navy-900"]);
    expect(unpairedColors("bg-white dark:bg-navy-800 text-navy-900 dark:text-horchata-100")).toEqual([]);
    expect(unpairedColors("bg-surface-raised text-ink border-line")).toEqual([]);
    expect(unpairedColors("hover:text-horchata-800 dark:hover:text-horchata-400")).toEqual([]);
    expect(unpairedColors("bg-brand-fill text-white")).toEqual([]);
    expect(unpairedColors("fixed inset-0 bg-black/50")).toEqual([]);
    expect(unpairedColors("bg-black")).toEqual(["bg-black"]);
    expect(unpairedColors("text-xs text-sm text-2xs")).toEqual([]);
  });
});
