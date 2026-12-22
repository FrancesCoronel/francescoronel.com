import { NextResponse } from "next/server";
import {
  BLUESKY_API,
  BLUESKY_DID,
  CONSTELLATION_API,
  blueskyUrlToAtUri,
  postUrlVariants,
  threadToDiscussion,
  toComment,
  type BskyThreadResponse,
  type DiscussionComment,
  type DiscussionResponse,
} from "@/lib/discussion";
import { MOCK_DISCUSSION } from "@/lib/discussion-mock";
import { bufferDiscussionLinks } from "@/lib/buffer-links";

/** How long Vercel's CDN and the fetch cache keep a post's discussion */
const CACHE_SECONDS = 600;
const TIMEOUT_MS = 5000;
/** Bluesky's getPosts takes at most 25 URIs */
const MAX_MENTIONS = 25;

// Where a Bluesky post can hold a link: a link card, or a link in the text
const LINK_PATHS = [".embed.external.uri", ".facets[app.bsky.richtext.facet].features[app.bsky.richtext.facet#link].uri"];

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: CACHE_SECONDS },
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

interface ConstellationLinks {
  linking_records?: { did: string; collection: string; rkey: string }[];
}

/** at:// URIs of Bluesky posts that link to the blog post, newest first */
async function findLinkingPosts(slug: string): Promise<string[]> {
  const requests = postUrlVariants(slug).flatMap((target) =>
    LINK_PATHS.map((path) =>
      getJson<ConstellationLinks>(
        `${CONSTELLATION_API}/links?${new URLSearchParams({ target, collection: "app.bsky.feed.post", path })}`
      )
    )
  );
  const uris = new Set<string>();
  for (const res of await Promise.all(requests)) {
    for (const r of res?.linking_records ?? []) {
      if (r.collection === "app.bsky.feed.post") uris.add(`at://${r.did}/app.bsky.feed.post/${r.rkey}`);
    }
  }
  return [...uris];
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9][a-z0-9-]{0,200}$/.test(slug)) {
    return NextResponse.json({ error: "Unknown post" }, { status: 400 });
  }

  const searchParams = new URL(request.url).searchParams;

  // Sample replies for previewing the section; production never serves them
  if (searchParams.get("mock") === "1" && process.env.VERCEL_ENV !== "production") {
    return NextResponse.json(MOCK_DISCUSSION, { headers: { "Cache-Control": "no-store" } });
  }

  // A Bluesky post named in the post's frontmatter wins over one found by its link
  const bskyParam = searchParams.get("bsky");
  const chosenRoot = bskyParam ? blueskyUrlToAtUri(bskyParam) : null;

  const linking = await findLinkingPosts(slug);
  const ownPosts = linking.filter((uri) => uri.startsWith(`at://${BLUESKY_DID}/`));
  const root = chosenRoot ?? ownPosts[0] ?? null;

  const [thread, mentionPosts, links] = await Promise.all([
    root
      ? getJson<BskyThreadResponse>(
          `${BLUESKY_API}/app.bsky.feed.getPostThread?${new URLSearchParams({ uri: root, depth: "6", parentHeight: "0" })}`
        )
      : null,
    (async () => {
      const others = linking.filter((uri) => !uri.startsWith(`at://${BLUESKY_DID}/`)).slice(0, MAX_MENTIONS);
      if (others.length === 0) return [];
      const qs = new URLSearchParams();
      for (const uri of others) qs.append("uris", uri);
      const res = await getJson<{ posts?: Parameters<typeof toComment>[0][] }>(
        `${BLUESKY_API}/app.bsky.feed.getPosts?${qs}`
      );
      return res?.posts ?? [];
    })(),
    // Where it went live on LinkedIn and Substack, from Buffer
    bufferDiscussionLinks(slug),
  ]);

  const bluesky = thread ? threadToDiscussion(thread) : null;
  // A reply in Frances's thread that links the post already shows as a comment
  const inThread = new Set<string>();
  const collect = (comments: DiscussionComment[]) =>
    comments.forEach((c) => {
      inThread.add(c.uri);
      collect(c.replies);
    });
  collect(bluesky?.comments ?? []);

  const mentions = mentionPosts
    .map(toComment)
    .filter((c): c is DiscussionComment => c != null && !inThread.has(c.uri))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const body: DiscussionResponse = { bluesky, mentions, ...(Object.keys(links).length > 0 && { links }) };
  return NextResponse.json(body, {
    headers: { "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=86400` },
  });
}
