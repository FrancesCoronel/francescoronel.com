/**
 * Deterministic checks for every post in content/posts. Each rule lists the
 * posts that break it, so a failure names the files to fix.
 *
 * Rules in "every post" apply to all ~700 posts. Rules in "new posts" apply
 * to posts dated NEW_POST_CUTOFF or later; old posts are being cleaned up one
 * rule at a time, and each cleanup moves its rule up into "every post".
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import remarkGfm from "remark-gfm";
import { serialize } from "next-mdx-remote/serialize";
import { describe, expect, it } from "vitest";
import { sanitizeMdxContent } from "./sanitize-mdx";
import categories from "@/content/categories.json";
import tags from "@/content/tags.json";
import skills from "@/content/skills.json";
import organizations from "@/content/organizations.json";
import projects from "@/content/projects.json";
import dedupRedirects from "@/scripts/dedup-redirects.json";

const POSTS_DIR = path.join(process.cwd(), "content/posts");
const NEXT_CONFIG = fs.readFileSync(path.join(process.cwd(), "next.config.ts"), "utf8");

/** Posts dated on or after this day must pass the "new posts" rules. */
const NEW_POST_CUTOFF = "2026-12-14";

interface PostFile {
  file: string;
  slug: string;
  data: Record<string, unknown>;
  content: string;
  /** The body with fenced and inline code removed, for prose checks. */
  prose: string;
}

const posts: PostFile[] = fs
  .readdirSync(POSTS_DIR)
  .filter((file) => file.endsWith(".mdx"))
  .map((file) => {
    const { data, content } = matter(fs.readFileSync(path.join(POSTS_DIR, file), "utf8"), {});
    const prose = content.replace(/^\s*(`{3,}|~{3,})[\s\S]*?^\s*\1\s*$/gm, "").replace(/`[^`\n]*`/g, "");
    return { file, slug: file.replace(/\.mdx$/, ""), data, content, prose };
  });

/** YAML dates come back as Date objects when unquoted and strings when quoted. */
const toDay = (value: unknown) => (value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? ""));
const dateOf = (post: PostFile) => toDay(post.data.date);
const newPosts = posts.filter((post) => dateOf(post) >= NEW_POST_CUTOFF);

/** Lists `${file}: ${problem}` for every post where `check` returns problems. */
function failures(list: PostFile[], check: (post: PostFile) => string[]): string[] {
  return list.flatMap((post) => check(post).map((problem) => `${post.file}: ${problem}`));
}

const postSlugs = new Set([...posts.map((p) => p.slug), ...projects.map((p) => p.slug)]);
const redirectSources = new Set(dedupRedirects.map((r) => r.source.replace(/^\/(blog|posts)\//, "")));

/** True when a file starts like an image, so a web page saved as .jpg is caught. */
function isImageFile(file: string): boolean {
  const head = fs.readFileSync(file).subarray(0, 256);
  const text = head.toString("latin1");
  return (
    (head[0] === 0xff && head[1] === 0xd8) ||
    text.startsWith("\x89PNG") ||
    text.startsWith("GIF8") ||
    (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") ||
    text.slice(4, 12) === "ftypavif" ||
    /^\s*<(\?xml|svg)/i.test(text)
  );
}

/** A /posts/ or /blog/ link opens a page if the slug is a post or something next.config.ts redirects. */
function linkResolves(slug: string): boolean {
  return postSlugs.has(slug) || redirectSources.has(slug) || NEXT_CONFIG.includes(`"${slug}"`) || NEXT_CONFIG.includes(`/${slug}"`);
}

/** Old WordPress uploads that 404 on this site; remove each once the file is restored. */
const KNOWN_MISSING_UPLOADS = new Set([
  "https://francescoronel.com/wp-content/uploads/2018/09/HorizonsOne-ProgramOverview.pdf",
  "https://francescoronel.com/wp-content/uploads/2018/09/Horizons_Immersive.pdf",
  "https://francescoronel.com/wp-content/uploads/2020/10/The-Unsuspecting-Beauty-Complexity-of-Web-Forms-Presenter-Notes.pdf",
  "https://francescoronel.com/wp-content/uploads/2020/10/The-Unsuspecting-Beauty-Complexity-of-Web-Forms.pdf",
  "https://francescoronel.com/wp-content/uploads/2020/11/Frances-CEN-Bootcamp-Certificate.pdf",
  "https://francescoronel.com/wp-content/uploads/2021/11/2021-01-21-Asana-Learning-Talk.pdf",
  "https://francescoronel.com/wp-content/uploads/2021/11/Aspen_Roundtable_on_Latino_Tech_Talent_3_Agenda__.pdf",
  "https://francescoronel.com/wp-content/uploads/2022/11/2020-09-24-Conexion-y-Cultura-con-Asana.pdf",
  "https://francescoronel.com/wp-content/uploads/2022/12/2021-07-16-Acceptance-Letter-Aspen.pdf",
  "https://francescoronel.com/wp-content/uploads/2022/12/2021-09-18-Aspen-Institute-Executive-Leadership-Seminar_-Screenplay-for-_Antigone_.pdf",
  "https://francescoronel.com/wp-content/uploads/2022/12/2021-11-10-Customer-Acquisition-Engineering-Hybrid-Team-Gathering.pdf",
  "https://francescoronel.com/wp-content/uploads/2022/12/Fuego-ERG-Best-Practices.pdf",
  "https://francescoronel.com/wp-content/uploads/2022/12/Overview-of-Techqueria-for-Signifyd-_-Frances-Coronel.pdf",
]);

/** Sites with no working https (gone, or refusing it); everything else must use https. */
const HTTP_ONLY = new Set([
  "http://codenation.org/",
  "http://conf.reactjs.com/",
  "http://creddle.io/",
  "http://hackathon.dominionenterprises.com/757-dev/",
  "http://hispanicsincomputing.org/index2020.html",
  "http://www.mariaartunduagamd.com/#about",
  "http://www.michellbrito.com/",
  "http://www.sabio.la/",
]);

describe("every post", () => {
  it("compiles as MDX, so it never falls back to raw text", async () => {
    const broken: string[] = [];
    for (const post of posts) {
      try {
        await serialize(sanitizeMdxContent(post.content), { mdxOptions: { remarkPlugins: [remarkGfm] } });
      } catch (error) {
        const reason = String((error as Error).message)
          .split("\n")
          .find((line) => line.trim() && !line.includes("[next-mdx-remote]"));
        broken.push(`${post.file}: ${reason?.trim() ?? "does not compile"}`);
      }
    }
    expect(broken).toEqual([]);
  }, 60_000);

  it("names a language on every code block", () => {
    expect(
      failures(posts, ({ content }) => {
        const problems: string[] = [];
        let fence: string | null = null;
        content.split("\n").forEach((line, i) => {
          const match = line.match(/^\s*(`{3,}|~{3,})\s*(\S*)/);
          if (!match) return;
          if (fence === null) {
            fence = match[1];
            if (!match[2]) problems.push(`body line ${i + 1} opens a code block with no language (use \`text\` for plain output)`);
          } else if (match[1].startsWith(fence) && !match[2]) {
            fence = null;
          }
        });
        if (fence !== null) problems.push("a code block is never closed");
        return problems;
      })
    ).toEqual([]);
  });

  it("has a title and a YYYY-MM-DD date, and its slug matches the file name", () => {
    expect(
      failures(posts, (post) => {
        const problems: string[] = [];
        if (typeof post.data.title !== "string" || !post.data.title.trim()) problems.push("missing title");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOf(post))) problems.push(`date "${dateOf(post)}" is not YYYY-MM-DD`);
        if (post.data.slug && post.data.slug !== post.slug) problems.push(`slug "${post.data.slug}" differs from the file name`);
        if (post.data.updated && toDay(post.data.updated) < dateOf(post)) problems.push("updated is before date");
        return problems;
      })
    ).toEqual([]);
  });

  it("has a title no other post uses", () => {
    // Same-title posts were usually one post imported twice (Webflow and WordPress):
    // merge them with a redirect, or retitle the one that is really different.
    const byTitle = new Map<string, string[]>();
    for (const post of posts) {
      const title = String(post.data.title ?? "").trim().toLowerCase();
      if (title) byTitle.set(title, [...(byTitle.get(title) ?? []), post.file]);
    }
    expect(
      [...byTitle.values()].filter((files) => files.length > 1).map((files) => `${files.join(", ")} share a title`)
    ).toEqual([]);
  });

  it("has a title of 70 characters or less, so search results show it whole", () => {
    expect(
      failures(posts, ({ data }) => {
        const title = String(data.title ?? "");
        return title.length > 70 ? [`title is ${title.length} characters; shorten it (the URL stays the same)`] : [];
      })
    ).toEqual([]);
  });

  it("only uses categories, tags and organizations that exist in content/*.json", () => {
    const known = {
      categories: new Set(categories.map((c) => c.slug)),
      tags: new Set([...tags.map((t) => t.slug), ...skills.map((s) => s.slug)]),
      organizations: new Set(organizations.map((o) => o.slug)),
    };
    expect(
      failures(posts, (post) =>
        (Object.keys(known) as (keyof typeof known)[]).flatMap((field) =>
          ((post.data[field] as string[] | undefined) ?? [])
            .filter((slug) => !known[field].has(slug))
            .map((slug) => `unknown ${field} "${slug}" (add it to content/${field}.json or fix the typo)`)
        )
      )
    ).toEqual([]);
  });

  it("has a 50 to 200 character excerpt for cards, search results and share previews", () => {
    expect(
      failures(posts, ({ data }) => {
        const excerpt = String(data.excerpt ?? "").trim();
        return excerpt.length < 50 || excerpt.length > 200
          ? [`excerpt is ${excerpt.length} characters; write one or two sentences (50 to 200) from the post`]
          : [];
      })
    ).toEqual([]);
  });

  it("links only to posts that exist", () => {
    // Inline links, href attributes, reference definitions ([x]: /posts/...) and <autolinks>
    const link = /(?:\]\(\s*<?|href=["']|^\s*\[[^\]]+\]:\s*<?|<)(?:https?:\/\/(?:www\.)?francescoronel\.com)?\/(?:posts|blog)\/(?:\d{4}\/\d{2}\/\d{2}\/)?([\w-]+)\/?(?=[)#?"'\s>]|$)/gm;
    expect(
      failures(posts, ({ prose }) =>
        [...prose.matchAll(link)].map((m) => m[1]).filter((slug) => !linkResolves(slug)).map((slug) => `links to missing post "${slug}"`)
      )
    ).toEqual([]);
  });

  it("links to its own pages directly and to other sites over https", () => {
    // Link targets: inline links, href attributes, reference definitions, <autolinks> and bare URLs
    const target = /(?:\]\(\s*<?|href=["']|^\s*\[[^\]]+\]:\s*<?|<|(?:^|\s))((?:https?:\/\/|\/)[^\s)"'<>]*)/gm;
    expect(
      failures(posts, ({ prose }) =>
        [...prose.matchAll(target)]
          .map((m) => m[1])
          .flatMap((url) => {
            if (/^https?:\/\/(www\.)?francescoronel\.com/i.test(url)) {
              return KNOWN_MISSING_UPLOADS.has(url) ? [] : [`use a relative path instead of ${url}`];
            }
            if (/^\/blog\//.test(url)) return [`use /posts/ instead of ${url}`];
            if (/^\/\d{4}\/\d{2}\/\d{2}\//.test(url)) return [`use the /posts/<slug> path instead of ${url}`];
            if (/^http:\/\//i.test(url) && !HTTP_ONLY.has(url)) return [`use https:// for ${url}`];
            return [];
          })
      )
    ).toEqual([]);
  });

  it("gives every image alt text that says what it shows", () => {
    expect(
      failures(posts, ({ prose }) => [
        ...[...prose.matchAll(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)/g)].filter(([, alt]) => !alt.trim()).map(([, , src]) => `image ${src} has no alt text`),
        ...[...prose.matchAll(/<(?:img|Image)\b[^>]*>/g)]
          .filter(([tag]) => !/\balt=["{]+[^"'}\s]/.test(tag))
          .map(([tag]) => `image ${tag.match(/src=["{]+([^"'}]+)/)?.[1] ?? ""} has no alt text`),
      ])
    ).toEqual([]);
  });

  it("shows only images that exist and are real image files", () => {
    const IMAGE_FILE = /\.(png|jpe?g|gif|webp|svg|avif)$/i;
    const problems = (src: string): string[] => {
      const file = src.split(/[?#]/)[0];
      if (/image-placeholder\.svg$/.test(file)) return [`image ${src} is a Webflow placeholder; restore or replace the picture`];
      // "![text](link)" to a page is a typo for "! [text](link)" and renders as a broken image
      if (!IMAGE_FILE.test(file)) return [`image ${src} doesn't point at an image file; is the "!" before a link a typo?`];
      if (!file.startsWith("/")) return [];
      const local = path.join(process.cwd(), "public", decodeURIComponent(file));
      if (!fs.existsSync(local)) return [`image ${src} is not in public/`];
      return isImageFile(local) ? [] : [`image ${src} is not an image (a saved web page?)`];
    };
    expect(
      failures(posts, ({ data, prose }) =>
        [
          String(data.featuredImage ?? ""),
          ...[...prose.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)].map((m) => m[1]),
          ...[...prose.matchAll(/<(?:img|Image)\b[^>]*>/g)].map((m) => m[0].match(/src=["{]+([^"'}]+)/)?.[1] ?? ""),
        ]
          .filter(Boolean)
          .flatMap(problems)
      )
    ).toEqual([]);
  });

  it("gives every skin-tone emoji the medium-brown tone (🏽)", () => {
    expect(
      failures(posts, ({ data, prose }) =>
        [...[prose, ...Object.values(data).filter((value) => typeof value === "string")].join("\n").matchAll(/\p{Emoji_Modifier_Base}(?!\u{1F3FD})/gu)].map((m) => `${m[0]} needs 🏽 after it`)
      )
    ).toEqual([]);
  });

  it("has no em dashes outside code and quotes", () => {
    // Words in “curly quotes” belong to someone else, so they keep their punctuation.
    expect(
      failures(posts, ({ data, prose }) =>
        [JSON.stringify(data), prose.replace(/“[^”]*”/g, "")].some((text) => text.includes("—"))
          ? ["contains an em dash (—); use a comma, colon, period or parentheses"]
          : []
      )
    ).toEqual([]);
  });

  it("has a real featured image, hosted on Vercel Blob or in public/images", () => {
    expect(
      failures(posts, ({ data }) => {
        const image = String(data.featuredImage ?? "");
        if (!image) return ["missing featuredImage"];
        if (/^\/images\/(categories|organizations)\//.test(image))
          return ["featuredImage is a generic category or logo picture; use a photo or graphic for this post"];
        if (!image.startsWith("/images/") && !/^https:\/\/[\w.]+\.public\.blob\.vercel-storage\.com\//.test(image))
          return ["featuredImage must be on Vercel Blob or under /images/"];
        if (image.startsWith("/images/") && !fs.existsSync(path.join(process.cwd(), "public", image)))
          return [`featuredImage ${image} is not in public/`];
        return [];
      })
    ).toEqual([]);
  });
});

describe(`new posts (dated ${NEW_POST_CUTOFF} or later)`, () => {
  it("hosts every image on Vercel Blob or in public/images", () => {
    const hosted = (src: string) => src.startsWith("/images/") || /^https:\/\/[\w.]+\.public\.blob\.vercel-storage\.com\//.test(src);
    expect(
      failures(newPosts, ({ prose }) => {
        const sources = [
          ...[...prose.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)].map((m) => m[1]),
          ...[...prose.matchAll(/<(?:img|Image)\b[^>]*>/g)].map((m) => m[0].match(/src=["{]+([^"'}]+)/)?.[1] ?? ""),
        ];
        return sources.filter((src) => src && !hosted(src)).map((src) => `image ${src} is hotlinked; upload it to Vercel Blob`);
      })
    ).toEqual([]);
  });
});
