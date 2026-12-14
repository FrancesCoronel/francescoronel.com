import fs from "fs";
import path from "path";
import { getAllBlogPosts } from "./content";
import type { BlogPost } from "./types";

/** The hand-written part of /llms.txt. The marker line is swapped for the generated section */
export const LLMS_TEMPLATE_PATH = path.join(process.cwd(), "content", "llms.md");
export const RECENT_WRITING_MARKER = "<!-- recent-writing -->";
export const RECENT_WRITING_COUNT = 8;

/** Trailing emoji in titles read as noise in plain text */
function plainTitle(title: string): string {
  return title.replace(/[\s\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]+$/u, "").trim();
}

/** "## Recent Writing" with the newest posts, so agents always see what Frances wrote lately */
export function recentWritingSection(
  posts: Pick<BlogPost, "slug" | "title" | "date" | "excerpt">[],
  siteUrl: string,
  count = RECENT_WRITING_COUNT,
): string {
  const lines = posts.slice(0, count).map((post) => {
    const url = `${siteUrl}/posts/${encodeURIComponent(post.slug)}`;
    const date = post.date.slice(0, 10);
    const excerpt = post.excerpt.replace(/\s+/g, " ").trim();
    return `- [${plainTitle(post.title)}](${url}) (${date})${excerpt ? `: ${excerpt}` : ""}`;
  });
  return ["## Recent Writing", "", ...lines, "", `More: ${siteUrl}/posts`].join("\n");
}

/** The full /llms.txt: the hand-written template with the recent posts filled in at build time */
export function llmsText(siteUrl: string, template = fs.readFileSync(LLMS_TEMPLATE_PATH, "utf-8")): string {
  if (!template.includes(RECENT_WRITING_MARKER)) {
    throw new Error(`content/llms.md is missing the ${RECENT_WRITING_MARKER} marker`);
  }
  return template.replace(RECENT_WRITING_MARKER, recentWritingSection(getAllBlogPosts(), siteUrl));
}
