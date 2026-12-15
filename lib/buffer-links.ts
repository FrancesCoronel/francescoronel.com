import { isPlatformUrl } from "./discussion";
import type { DiscussionLinks } from "./types";

/**
 * Finds where a blog post went live on LinkedIn and Substack, so its
 * "Comment on LinkedIn / Substack" buttons appear without editing frontmatter.
 *
 * The cross-post workflow sends every new post to Buffer with the post's URL
 * in the text. Once Frances publishes the draft, Buffer records the live
 * post's address (`externalLink`). This reads her latest sent posts and maps
 * each blog post slug to those addresses.
 *
 * Needs BUFFER_API_KEY on the server; without it there are no links.
 * Both Buffer requests share one cache entry for the whole site, so Buffer
 * sees at most a couple of requests an hour however many posts are read.
 */

export const BUFFER_API = "https://api.buffer.com";
/** Seconds to keep Buffer's answer: a newly published share shows up within this */
export const BUFFER_CACHE_SECONDS = 3600;
/** How many recently sent posts to look through (several months of shares) */
export const SENT_POSTS = 100;
const TIMEOUT_MS = 5000;

type Platform = "linkedin" | "substack";

export interface BufferSentPost {
  text?: string | null;
  channelService?: string | null;
  externalLink?: string | null;
  sentAt?: string | null;
}

// A link to a blog post anywhere in the text, with or without www
const POST_LINK = /https?:\/\/(?:www\.)?francescoronel\.com\/posts\/([a-z0-9][a-z0-9-]*)/g;

/**
 * Slug to live share links. When a post was shared more than once on a
 * network, the first share wins, since that's where the conversation started.
 */
export function linksBySlug(posts: BufferSentPost[]): Record<string, DiscussionLinks> {
  const oldestFirst = [...posts].sort((a, b) => (a.sentAt ?? "").localeCompare(b.sentAt ?? ""));
  const result: Record<string, DiscussionLinks> = {};
  for (const post of oldestFirst) {
    const platform = String(post.channelService ?? "").toLowerCase() as Platform;
    if (platform !== "linkedin" && platform !== "substack") continue;
    if (!isPlatformUrl(platform, post.externalLink)) continue;
    for (const [, slug] of (post.text ?? "").matchAll(POST_LINK)) {
      const links = (result[slug] ??= {});
      links[platform] ??= post.externalLink;
    }
  }
  return result;
}

async function buffer<T>(apiKey: string, query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(BUFFER_API, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    // A POST is only cached when asked to; the same body is sent for every post
    cache: "force-cache",
    next: { revalidate: BUFFER_CACHE_SECONDS, tags: ["buffer-links"] },
  });
  const json = (await res.json()) as { data?: T; errors?: unknown };
  if (!res.ok || json.errors || !json.data) throw new Error(`Buffer API ${res.status}`);
  return json.data;
}

/** Live LinkedIn and Substack links for one blog post, or {} when there are none or Buffer can't be reached */
export async function bufferDiscussionLinks(slug: string): Promise<DiscussionLinks> {
  const apiKey = process.env.BUFFER_API_KEY;
  if (!apiKey) return {};
  try {
    const { account } = await buffer<{ account: { organizations: { id: string }[] } }>(
      apiKey,
      "query { account { organizations { id } } }"
    );
    const posts: BufferSentPost[] = [];
    for (const org of account.organizations) {
      const data = await buffer<{ posts: { edges?: { node: BufferSentPost }[] | null } }>(
        apiKey,
        `query SentPosts($orgId: OrganizationId!, $first: Int) {
          posts(first: $first, input: {
            organizationId: $orgId,
            filter: { status: [sent] },
            sort: [{ field: dueAt, direction: desc }]
          }) {
            edges { node { text channelService externalLink sentAt } }
          }
        }`,
        { orgId: org.id, first: SENT_POSTS }
      );
      posts.push(...(data.posts.edges ?? []).map((e) => e.node));
    }
    return linksBySlug(posts)[slug] ?? {};
  } catch {
    return {};
  }
}
