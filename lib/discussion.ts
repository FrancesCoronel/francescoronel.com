/**
 * Discussion under blog posts: replies to the Bluesky post that shared a blog
 * post, plus links to where it was shared on LinkedIn and Substack.
 *
 * Only Bluesky has an open API for reading replies. LinkedIn restricts reading
 * comments to approved partners (`r_member_social_feed`), and Substack has no
 * public API, so those two show as links only.
 */
import type { DiscussionLinks } from "./types";

/** Frances's Bluesky account; her own posts become the thread shown under a post */
export const BLUESKY_HANDLE = "francescoronel.bsky.social";
export const BLUESKY_DID = "did:plc:th6btaasukpr3vbco5ymn4hf";

export const BLUESKY_API = "https://public.api.bsky.app/xrpc";
/** Constellation indexes which Bluesky posts link to a URL (data from January 2025 on) */
export const CONSTELLATION_API = "https://constellation.microcosm.blue";

/** The hosts each platform's share URL may use */
const PLATFORM_HOSTS: Record<keyof DiscussionLinks, (host: string) => boolean> = {
  bluesky: (h) => h === "bsky.app",
  linkedin: (h) => h === "linkedin.com" || h.endsWith(".linkedin.com") || h === "lnkd.in",
  substack: (h) => h === "substack.com" || h.endsWith(".substack.com"),
};

/** True when `url` is an https URL on the platform's own domain */
export function isPlatformUrl(platform: keyof DiscussionLinks, url: unknown): url is string {
  if (typeof url !== "string") return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && PLATFORM_HOSTS[platform](u.hostname.replace(/^www\./, ""));
  } catch {
    return false;
  }
}

/** Picks the valid share URLs out of a post's frontmatter, as `{ discussion }` or `{}` */
export function discussionLinks(frontmatter: Partial<Record<keyof DiscussionLinks, unknown>>): {
  discussion?: DiscussionLinks;
} {
  const links: DiscussionLinks = {};
  for (const platform of ["bluesky", "linkedin", "substack"] as const) {
    const url = frontmatter[platform];
    if (isPlatformUrl(platform, url)) links[platform] = url;
  }
  return Object.keys(links).length > 0 ? { discussion: links } : {};
}

/** `https://bsky.app/profile/<handle or did>/post/<rkey>` to an at:// URI, or null */
export function blueskyUrlToAtUri(url: string): string | null {
  // Accept what isPlatformUrl accepts: www.bsky.app, a query string or a fragment
  if (!isPlatformUrl("bluesky", url)) return null;
  const m = new URL(url).pathname.match(/^\/profile\/([A-Za-z0-9.:_-]+)\/post\/([A-Za-z0-9]+)\/?$/);
  return m ? `at://${m[1]}/app.bsky.feed.post/${m[2]}` : null;
}

/** at:// URI of a post to its bsky.app URL */
export function atUriToBlueskyUrl(uri: string, handle?: string): string {
  const m = uri.match(/^at:\/\/([^/]+)\/app\.bsky\.feed\.post\/([^/]+)$/);
  if (!m) return "https://bsky.app";
  return `https://bsky.app/profile/${handle || m[1]}/post/${m[2]}`;
}

/** The forms of a post's URL people paste: with or without www, with or without a trailing slash */
export function postUrlVariants(slug: string): string[] {
  return ["https://francescoronel.com", "https://www.francescoronel.com"].flatMap((origin) => [
    `${origin}/posts/${slug}`,
    `${origin}/posts/${slug}/`,
  ]);
}

// ── Rendering text ───────────────────────────────────────────────────

export interface TextSegment {
  text: string;
  href?: string;
}

interface Facet {
  index: { byteStart: number; byteEnd: number };
  features: { $type: string; uri?: string; did?: string; tag?: string }[];
}

function facetHref(feature: Facet["features"][number]): string | undefined {
  if (feature.$type === "app.bsky.richtext.facet#link" && feature.uri && /^https?:\/\//.test(feature.uri)) {
    return feature.uri;
  }
  if (feature.$type === "app.bsky.richtext.facet#mention" && feature.did) {
    return `https://bsky.app/profile/${feature.did}`;
  }
  if (feature.$type === "app.bsky.richtext.facet#tag" && feature.tag) {
    return `https://bsky.app/hashtag/${encodeURIComponent(feature.tag)}`;
  }
  return undefined;
}

/**
 * Splits a post's text into plain and linked runs. Bluesky facets index
 * UTF-8 bytes, not string characters, so the text is sliced as bytes.
 */
export function textSegments(text: string, facets: Facet[] = []): TextSegment[] {
  const bytes = new TextEncoder().encode(text);
  const decode = (start: number, end: number) => new TextDecoder().decode(bytes.slice(start, end));
  const sorted = facets
    .filter((f) => f.index && f.index.byteStart < f.index.byteEnd && f.index.byteEnd <= bytes.length)
    .sort((a, b) => a.index.byteStart - b.index.byteStart);

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const facet of sorted) {
    const { byteStart, byteEnd } = facet.index;
    if (byteStart < cursor) continue; // overlapping facet
    if (byteStart > cursor) segments.push({ text: decode(cursor, byteStart) });
    const href = facet.features.map(facetHref).find(Boolean);
    segments.push(href ? { text: decode(byteStart, byteEnd), href } : { text: decode(byteStart, byteEnd) });
    cursor = byteEnd;
  }
  if (cursor < bytes.length) segments.push({ text: decode(cursor, bytes.length) });
  return segments;
}

// ── Threads ──────────────────────────────────────────────────────────

export interface DiscussionComment {
  uri: string;
  url: string;
  author: { name: string; handle: string; avatar?: string; isFrances: boolean };
  segments: TextSegment[];
  createdAt: string;
  likeCount: number;
  replies: DiscussionComment[];
}

export interface BlueskyDiscussion {
  url: string;
  likeCount: number;
  repostCount: number;
  replyCount: number;
  comments: DiscussionComment[];
}

export interface DiscussionResponse {
  bluesky: BlueskyDiscussion | null;
  /** Other people's Bluesky posts that link to the blog post */
  mentions: DiscussionComment[];
  /** Live LinkedIn and Substack posts found through Buffer (or the preview mock's); the post's own frontmatter wins */
  links?: DiscussionLinks;
}

/* The parts of Bluesky's API responses this file reads */
interface BskyPostView {
  uri: string;
  author: { did: string; handle: string; displayName?: string; avatar?: string; labels?: { val: string }[] };
  record: { text?: string; facets?: Facet[]; createdAt?: string };
  likeCount?: number;
  repostCount?: number;
  replyCount?: number;
  labels?: { val: string }[];
  indexedAt?: string;
}

interface BskyThreadNode {
  $type?: string;
  post?: BskyPostView;
  replies?: BskyThreadNode[];
}

export interface BskyThreadResponse {
  thread?: BskyThreadNode;
  threadgate?: { record?: { hiddenReplies?: string[] } };
}

/** Moderation labels that keep a reply off the site (Bluesky's own "!hide" and adult labels) */
const HIDDEN_LABELS = new Set(["!hide", "!takedown", "!warn", "porn", "sexual", "nudity", "graphic-media", "gore", "spam"]);

function isHidden(post: BskyPostView): boolean {
  const labels = [...(post.labels ?? []), ...(post.author.labels ?? [])];
  return labels.some((l) => HIDDEN_LABELS.has(l.val));
}

/**
 * Just the first name: the first word of the Bluesky display name that has a
 * letter or digit in it, or the first part of the handle when there's none.
 */
export function firstName(displayName: string | undefined, handle: string) {
  const word = (displayName ?? "").trim().split(/\s+/).find((w) => /[\p{L}\p{N}]/u.test(w));
  return word ?? handle.split(".")[0];
}

/** A Bluesky post as a comment, or null when it should stay hidden */
export function toComment(post: BskyPostView): DiscussionComment | null {
  if (isHidden(post) || !post.record?.text?.trim()) return null;
  return {
    uri: post.uri,
    url: atUriToBlueskyUrl(post.uri, post.author.handle),
    author: {
      name: firstName(post.author.displayName, post.author.handle),
      handle: post.author.handle,
      avatar: post.author.avatar,
      isFrances: post.author.did === BLUESKY_DID,
    },
    segments: textSegments(post.record.text, post.record.facets),
    createdAt: post.record.createdAt || post.indexedAt || "",
    likeCount: post.likeCount ?? 0,
    replies: [],
  };
}

function toComments(nodes: BskyThreadNode[] | undefined, hidden: Set<string>, depth: number): DiscussionComment[] {
  if (!nodes || depth > 6) return [];
  const comments: DiscussionComment[] = [];
  for (const node of nodes) {
    // Blocked and deleted replies come back as other $types without a post
    if (node.$type !== "app.bsky.feed.defs#threadViewPost" || !node.post) continue;
    if (hidden.has(node.post.uri)) continue;
    const comment = toComment(node.post);
    if (!comment) continue;
    comment.replies = toComments(node.replies, hidden, depth + 1).sort(byDate);
    comments.push(comment);
  }
  return comments;
}

const byDate = (a: DiscussionComment, b: DiscussionComment) => a.createdAt.localeCompare(b.createdAt);

/** Most liked first, then oldest first */
const byLikes = (a: DiscussionComment, b: DiscussionComment) => b.likeCount - a.likeCount || byDate(a, b);

/** Turns a getPostThread response into the discussion shown under a post */
export function threadToDiscussion(res: BskyThreadResponse): BlueskyDiscussion | null {
  const root = res.thread;
  if (!root || root.$type !== "app.bsky.feed.defs#threadViewPost" || !root.post) return null;
  const hidden = new Set(res.threadgate?.record?.hiddenReplies ?? []);
  return {
    url: atUriToBlueskyUrl(root.post.uri, root.post.author.handle),
    likeCount: root.post.likeCount ?? 0,
    repostCount: root.post.repostCount ?? 0,
    replyCount: root.post.replyCount ?? 0,
    comments: toComments(root.replies, hidden, 1).sort(byLikes),
  };
}

/** Total comments in a tree, replies included */
export function countComments(comments: DiscussionComment[]): number {
  return comments.reduce((n, c) => n + 1 + countComments(c.replies), 0);
}
