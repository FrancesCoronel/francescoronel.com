import remarkGfm from "remark-gfm";
import cache from "@/content/link-previews.json";
import { sanitizeMdxContent } from "./sanitize-mdx";

/**
 * Link preview cards for bare URLs in posts.
 *
 * The card data lives in content/link-previews.json, so builds make no
 * network calls for it. `npm run links:refresh` (scripts/refresh-link-previews.ts)
 * fetches the head of any page that isn't cached yet, and a unit test fails
 * when a post links to a URL the cache is missing.
 */
export interface LinkPreviewData {
  title: string;
  description: string;
  image: string | null;
  siteName: string;
}

/** `null` means the page has no usable preview, so the post shows a plain link. */
export type LinkPreviewCache = Record<string, LinkPreviewData | null>;

const previews = cache as LinkPreviewCache;

/** The cached card for `url`: data, `null` for a plain link, or `undefined` when it was never fetched. */
export function getCachedLinkPreview(url: string): LinkPreviewData | null | undefined {
  return Object.hasOwn(previews, url) ? previews[url] : undefined;
}

export function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]+)/);
  return match ? match[1] : null;
}

export function extractInstagramId(url: string): string | null {
  const match = url.match(/instagram\.com\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/);
  return match ? match[1] : null;
}

/** A Spotify episode or show URL, as `{ kind, id }`, for the Spotify embed player. */
export function extractSpotifyEmbed(url: string): { kind: "episode" | "show"; id: string } | null {
  const match = url.match(/open\.spotify\.com\/(episode|show)\/([A-Za-z0-9]{22})/);
  return match ? { kind: match[1] as "episode" | "show", id: match[2] } : null;
}

export function extractTweetId(url: string): string | null {
  const match = url.match(/(?:twitter\.com|x\.com)\/\w+\/status\/(\d+)/);
  return match ? match[1] : null;
}

export function isExternalHref(href: string): boolean {
  return href.startsWith("http") || href.startsWith("//");
}

/** True when a bare link (its text is its URL) renders as a preview card rather than an embed (tweet, YouTube, Instagram, Spotify). */
export function isPreviewCardUrl(href: string): boolean {
  return (
    isExternalHref(href) &&
    !extractTweetId(href) &&
    !extractYouTubeId(href) &&
    !extractInstagramId(href) &&
    !extractSpotifyEmbed(href)
  );
}

interface MdastNode {
  type: string;
  url?: string;
  value?: string;
  children?: MdastNode[];
}

function collectFrom(node: MdastNode, urls: Set<string>) {
  const children = node.children ?? [];
  if (node.type === "link" && node.url) {
    const [only, ...rest] = children;
    if (!rest.length && only?.type === "text" && only.value === node.url && isPreviewCardUrl(node.url)) {
      urls.add(node.url);
    }
  }
  for (const child of children) collectFrom(child, urls);
}

/**
 * Every URL in an MDX post that renders as a preview card. It parses the post
 * the same way the post page does (sanitized, remark-gfm), so it finds exactly
 * the links MdxLink turns into cards. A post that fails to compile renders as
 * plain text, so it has none.
 */
export async function collectPreviewUrls(source: string): Promise<string[]> {
  const urls = new Set<string>();
  // The links are known once remark has parsed the post, so stop the compile
  // there: the rest of it (rehype, JS output) is most of the cost.
  let parsed = false;
  const collect = () => (tree: MdastNode) => {
    collectFrom(tree, urls);
    parsed = true;
    throw new Error("Links collected");
  };
  try {
    // Loaded on demand: the compiler is ESM-only, and the refresh script runs this file under tsx as CommonJS
    const { serialize } = await import("next-mdx-remote/serialize");
    await serialize(sanitizeMdxContent(source), {
      mdxOptions: { remarkPlugins: [remarkGfm, collect] },
    });
  } catch {
    // A post that fails to parse renders as plain text, so it has no cards
    if (!parsed) return [];
  }
  return [...urls];
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  copy: "©",
  reg: "®",
  trade: "™",
};

/**
 * Decodes named, decimal (&#39;) and hex (&#x27;) entities in one pass, so an
 * escaped entity like &amp;lt; becomes &lt; and is not decoded twice. Unknown
 * or invalid entities are left as they are.
 */
export function decodeHtmlEntities(str: string): string {
  return str.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    if (code[0] !== "#") return NAMED_ENTITIES[code.toLowerCase()] ?? entity;
    const point = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
}

function decodeOrNull(str: string | null): string | null {
  return str === null ? null : decodeHtmlEntities(str);
}

/** Sites sometimes give a relative og:image; resolve it against the page so it doesn't point at our own domain. */
function absoluteUrl(src: string | null, base: string): string | null {
  if (!src) return null;
  try {
    return new URL(src, base).href;
  } catch {
    return null;
  }
}

/** Reads the card fields from a page's Open Graph, Twitter and plain meta tags. */
export function parseLinkPreview(html: string, url: string, finalUrl = url): LinkPreviewData | null {
  function getMeta(attr: string, value: string): string | null {
    const a = new RegExp(`<meta[^>]+${attr}=["']${value}["'][^>]+content=["']([^"']+)["']`, "i");
    const b = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+${attr}=["']${value}["']`, "i");
    return (html.match(a) ?? html.match(b))?.[1] ?? null;
  }

  const title =
    getMeta("property", "og:title") ??
    getMeta("name", "twitter:title") ??
    html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ??
    "";

  if (!title) return null;

  return {
    title: decodeHtmlEntities(title),
    description: decodeHtmlEntities(
      getMeta("property", "og:description") ??
        getMeta("name", "twitter:description") ??
        getMeta("name", "description") ??
        ""
    ),
    image: absoluteUrl(decodeOrNull(getMeta("property", "og:image") ?? getMeta("name", "twitter:image")), finalUrl),
    siteName: decodeHtmlEntities(
      getMeta("property", "og:site_name") ?? new URL(url).hostname.replace(/^www\./, "")
    ),
  };
}

/** Stop reading a page once its <head> is done, or after this many bytes. */
export const MAX_HEAD_BYTES = 1024 * 1024;

/**
 * Fetches just enough of a page to read its preview: the response is read
 * until </head> (or MAX_HEAD_BYTES) and the rest is never downloaded.
 * Anything that isn't HTML (PDFs, images) is skipped without reading the body.
 */
export async function fetchLinkPreview(
  url: string,
  fetchImpl: typeof fetch = fetch
): Promise<LinkPreviewData | null> {
  try {
    const res = await fetchImpl(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; francescoronel.com link preview)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(10_000),
    });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !res.body || (type && !/html|xml/i.test(type))) {
      await res.body?.cancel();
      return null;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let html = "";
    let bytes = 0;
    while (bytes < MAX_HEAD_BYTES && !/<\/head>/i.test(html)) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      html += decoder.decode(value, { stream: true });
    }
    await reader.cancel();

    return parseLinkPreview(html, url, res.url || url);
  } catch {
    return null;
  }
}
