import { siteConfig } from "@/lib/metadata";
import type { Post } from "@/lib/types";

/** Markdown twin of a post page, served at /posts/<slug>.md */
export function postMarkdownPath(slug: string): string {
  return `/posts/${slug}.md`;
}

const FENCE = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gm;

/** Reads a JSX attribute's string value, e.g. url="..." */
function attr(attrs: string, name: string): string | undefined {
  return attrs.match(new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)'|\\{["'\`]([^"'\`]*)["'\`]\\})`))?.slice(1).find(Boolean);
}

/**
 * Turns MDX into plain Markdown: drops ESM lines and JSX comments, replaces
 * self-closing components with a link (when they point at a URL) or nothing,
 * and unwraps paired components so their Markdown children stay. HTML tags
 * and fenced code blocks are left as they are.
 */
export function mdxToMarkdown(mdx: string): string {
  const fences: string[] = [];
  const protectedText = mdx.replace(FENCE, (block) => {
    fences.push(block);
    return `\u0000FENCE${fences.length - 1}\u0000`;
  });

  const converted = protectedText
    .replace(/^(?:import|export)\s.*$/gm, "")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    // <Component ... /> on its own: a link if it carries one, otherwise dropped
    .replace(/<([A-Z][\w.]*)\b([^>]*?)\/>/g, (_, name: string, attrs: string) => {
      const url = attr(attrs, "url") ?? attr(attrs, "href") ?? attr(attrs, "src");
      if (!url) return "";
      const label = attr(attrs, "title") ?? attr(attrs, "alt") ?? url;
      return `[${label}](${url})`;
    })
    // <Component ...> and </Component>: keep what's between them
    .replace(/<\/?[A-Z][\w.]*\b[^>]*>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return converted.replace(/\u0000FENCE(\d+)\u0000/g, (_, i: string) => fences[Number(i)]);
}

function projectBody(post: Post): string {
  const lines: string[] = [];
  if (post.tagline) lines.push(post.tagline, "");
  if (post.highlights?.length) lines.push(...post.highlights.map((h) => `- ${h}`), "");
  const links = [
    post.projectUrl && `[Project](${post.projectUrl})`,
    post.github && `[GitHub](https://github.com/${post.github})`,
  ].filter(Boolean);
  if (links.length) lines.push(`Links: ${links.join(", ")}`, "");
  return lines.join("\n").trim();
}

/** The whole post as Markdown, with title, dates and canonical URL at the top */
export function postToMarkdown(post: Post): string {
  const canonical = `${siteConfig.siteUrl}/posts/${post.slug}`;
  const meta = [
    `- Author: ${siteConfig.author}`,
    `- Published: ${post.date}`,
    post.updated ? `- Updated: ${post.updated}` : null,
    `- Canonical URL: ${canonical}`,
    post.categories.length ? `- Categories: ${post.categories.join(", ")}` : null,
    post.tags.length ? `- Tags: ${post.tags.join(", ")}` : null,
  ].filter(Boolean);

  const body = post.postType === "project" ? projectBody(post) : mdxToMarkdown(post.content);

  return [
    `# ${post.title}`,
    "",
    ...meta,
    "",
    ...(post.excerpt ? [`> ${post.excerpt.replace(/\s*\n\s*/g, " ")}`, ""] : []),
    body,
    "",
  ].join("\n");
}

/**
 * Served at /llms-full.txt: the essays in full, newest first, each with its
 * own title, dates and canonical URL, so an agent can read and quote them
 * from one fetch.
 */
export function llmsFullText(essays: Post[]): string {
  const intro = [
    `# ${siteConfig.author}: essays in full`,
    "",
    `> Every essay by ${siteConfig.author} on ${siteConfig.siteUrl}, newest first, as Markdown. Quote with the canonical URL under each title. The site overview is at ${siteConfig.siteUrl}/llms.txt, and any post is available as Markdown by adding .md to its URL.`,
    "",
  ].join("\n");
  return [intro, ...essays.map(postToMarkdown)].join("\n---\n\n");
}
