/**
 * Renders a post's MDX body as plain, self-contained HTML for the RSS feed
 * (`<content:encoded>`), so feed readers, newsletter tools and AI crawlers get
 * the whole post instead of the excerpt.
 *
 * It parses the body the same way the post page does (MDX + GFM, after
 * `sanitizeMdxContent`) but skips React: lowercase JSX like `<img>` or
 * `<iframe>` becomes plain HTML, site components become simple fallbacks
 * (a `<CardList>` keeps its list, a `<LinkedInEmbed>` becomes a link), and
 * every site path ("/images/a.png", "#heading") is made absolute, since feed
 * readers resolve links against the feed, not the post.
 */
import type { Element, ElementContent, Properties, Root as HastRoot } from "hast";
import type { Root as MdastRoot } from "mdast";
import type { MdxJsxAttribute, MdxJsxFlowElement, MdxJsxTextElement } from "mdast-util-mdx-jsx";
import type { State } from "mdast-util-to-hast";
import { toHtml } from "hast-util-to-html";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";
import { sanitizeMdxContent } from "@/lib/sanitize-mdx";

type JsxNode = MdxJsxFlowElement | MdxJsxTextElement;

/** Tags a feed reader shouldn't run or can't use. Dropped with their contents. */
const DROPPED_TAGS = new Set(["script", "style", "noscript", "form", "input", "button", "object", "embed"]);

/** Attributes whose value is a URL that may be a site path. */
const URL_ATTRIBUTES = new Set(["href", "src", "poster", "cite"]);

/** Literal attributes of a JSX element. Expression attributes (`{...}`) and event handlers are dropped. */
function literalAttributes(node: JsxNode): Record<string, string | true> {
  const attrs: Record<string, string | true> = {};
  for (const attr of node.attributes) {
    if (attr.type !== "mdxJsxAttribute") continue;
    const { name, value } = attr as MdxJsxAttribute;
    if (/^on/i.test(name)) continue;
    if (value === null || value === undefined) attrs[name] = true;
    else if (typeof value === "string") attrs[name] = value;
  }
  return attrs;
}

function jsxToHast(state: State, node: JsxNode): ElementContent | ElementContent[] | undefined {
  const name = node.name;
  const children = state.all(node) as ElementContent[];
  // Fragments (<>...</>) and unknown components keep their content.
  if (!name) return children;

  if (name === "LinkedInEmbed") {
    const { url } = literalAttributes(node);
    if (typeof url !== "string") return undefined;
    return {
      type: "element",
      tagName: "p",
      properties: {},
      children: [
        {
          type: "element",
          tagName: "a",
          properties: { href: url },
          children: [{ type: "text", value: "View the post on LinkedIn" }],
        },
      ],
    };
  }

  // Site components (<CardList>, ...) render their children as-is.
  if (/^[A-Z]/.test(name) || name.includes(".")) return children;

  const tagName = name.toLowerCase();
  if (DROPPED_TAGS.has(tagName)) return undefined;

  const properties: Properties = {};
  for (const [key, value] of Object.entries(literalAttributes(node))) {
    // JSX spells these the React way; HTML wants the attribute names.
    const attr = key === "className" ? "class" : key === "htmlFor" ? "for" : key;
    properties[attr] = value;
  }
  return { type: "element", tagName, properties, children };
}

/** Make a site path or same-page anchor absolute. Full URLs, mailto: etc. are left alone. */
function absolutize(value: string, siteUrl: string, postUrl: string): string {
  if (value.startsWith("#")) return postUrl + value;
  // Protocol-relative "//host/path" from old posts: feed readers may not know the scheme.
  if (value.startsWith("//")) return "https:" + value;
  if (value.startsWith("/")) return siteUrl + value;
  return value;
}

/** Drops `javascript:` URLs and makes the rest absolute. */
function rewriteUrls(tree: HastRoot, siteUrl: string, postUrl: string) {
  visit(tree, "element", (node: Element, index, parent) => {
    if (DROPPED_TAGS.has(node.tagName) && parent && index !== undefined) {
      parent.children.splice(index, 1);
      return [SKIP, index];
    }
    for (const [key, value] of Object.entries(node.properties)) {
      if (/^on/i.test(key)) {
        delete node.properties[key];
        continue;
      }
      if (typeof value !== "string") continue;
      if (URL_ATTRIBUTES.has(key)) {
        if (/^\s*javascript:/i.test(value)) delete node.properties[key];
        else node.properties[key] = absolutize(value, siteUrl, postUrl);
      } else if (key === "srcSet" || key === "srcset") {
        node.properties[key] = value
          .split(",")
          .map((candidate) => {
            const [url, ...descriptor] = candidate.trim().split(/\s+/);
            return [absolutize(url, siteUrl, postUrl), ...descriptor].join(" ");
          })
          .join(", ");
      }
    }
  });
}

/** Drops MDX import/export statements and `{expressions}`, which have no HTML form. */
function dropMdxCode(tree: MdastRoot) {
  visit(tree, (node, index, parent) => {
    if (
      (node.type === "mdxjsEsm" || node.type === "mdxFlowExpression" || node.type === "mdxTextExpression") &&
      parent &&
      index !== undefined
    ) {
      parent.children.splice(index, 1);
      return [SKIP, index];
    }
  });
}

const parser = unified().use(remarkParse).use(remarkMdx).use(remarkGfm);

/**
 * The post body as HTML with absolute URLs, or `null` when the MDX doesn't
 * parse (the post page falls back to raw text then; the feed keeps the excerpt).
 */
export async function renderFeedHtml(content: string, siteUrl: string, postUrl: string): Promise<string | null> {
  try {
    const mdast = parser.parse(sanitizeMdxContent(content)) as MdastRoot;
    dropMdxCode(mdast);
    const transformed = (await parser.run(mdast)) as MdastRoot;
    const hast = (await unified()
      .use(remarkRehype, {
        handlers: {
          mdxJsxFlowElement: jsxToHast,
          mdxJsxTextElement: jsxToHast,
        },
      })
      .run(transformed)) as HastRoot;
    rewriteUrls(hast, siteUrl, postUrl);
    return toHtml(hast);
  } catch {
    return null;
  }
}
