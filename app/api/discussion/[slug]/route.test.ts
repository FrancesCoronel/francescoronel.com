import { afterEach, describe, expect, it, vi } from "vitest";
import { BLUESKY_DID } from "@/lib/discussion";
import { GET } from "./route";

const bufferLinks = vi.hoisted(() => vi.fn(async (): Promise<Record<string, string>> => ({})));
vi.mock("@/lib/buffer-links", () => ({ bufferDiscussionLinks: bufferLinks }));


function reply(uri: string, text: string) {
  return {
    $type: "app.bsky.feed.defs#threadViewPost",
    post: { uri, author: { did: "did:plc:a", handle: "a.bsky.social" }, record: { text, createdAt: "2026-12-01T00:00:00Z" }, likeCount: 0 },
    replies: [],
  };
}

function mockFetch({ linking = [] as { did: string; rkey: string; collection?: string }[], fail = false, postsDown = false } = {}) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      calls.push(url);
      if (fail) throw new Error("network");
      const u = new URL(url);
      if (u.hostname === "constellation.microcosm.blue") {
        // Only the first variant and path has records, like real data
        const first = u.searchParams.get("target") === "https://francescoronel.com/posts/hello" && u.searchParams.get("path") === ".embed.external.uri";
        if (u.searchParams.get("path")?.startsWith(".facets")) return new Response("busy", { status: 503 });
        return Response.json({ linking_records: first ? linking.map((l) => ({ collection: "app.bsky.feed.post", ...l })) : [] });
      }
      if (u.pathname.endsWith("getPostThread")) {
        return Response.json({
          thread: {
            $type: "app.bsky.feed.defs#threadViewPost",
            post: { uri: u.searchParams.get("uri"), author: { did: BLUESKY_DID, handle: "francescoronel.bsky.social" }, record: { text: "new post" }, likeCount: 3 },
            replies: [reply("at://did:plc:a/app.bsky.feed.post/r1", "great read")],
          },
        });
      }
      if (u.pathname.endsWith("getPosts")) {
        if (postsDown) return Response.json({});
        return Response.json({
          posts: u.searchParams.getAll("uris").map((uri, i) => ({ uri, author: { did: "did:plc:b", handle: "b.bsky.social" }, record: { text: "sharing this", createdAt: `2026-12-0${i + 1}T00:00:00Z` } })),
        });
      }
      return new Response("not found", { status: 404 });
    })
  );
  return calls;
}

const call = (slug: string, qs = "") =>
  GET(new Request(`https://francescoronel.com/api/discussion/${slug}${qs}`), { params: Promise.resolve({ slug }) });

afterEach(() => vi.unstubAllGlobals());

describe("GET /api/discussion/[slug]", () => {
  it("serves sample replies for previews, but never in production", async () => {
    const calls = mockFetch();
    const body = await (await call("hello", "?mock=1")).json();
    expect(body.bluesky.comments.length).toBeGreaterThan(0);
    expect(body.links.linkedin).toContain("linkedin.com");
    expect(calls).toEqual([]);

    vi.stubEnv("VERCEL_ENV", "production");
    expect(await (await call("hello", "?mock=1")).json()).toEqual({ bluesky: null, mentions: [] });
    vi.unstubAllEnvs();
  });

  it("rejects slugs that aren't post slugs", async () => {
    mockFetch();
    expect((await call("../etc")).status).toBe(400);
  });

  it("finds Frances's own Bluesky post by its link and returns its replies, with other shares as mentions", async () => {
    mockFetch({
      linking: [
        { did: "did:plc:b", rkey: "share" },
        { did: BLUESKY_DID, rkey: "root" },
        { did: "did:plc:c", rkey: "later" },
        { did: "did:plc:d", rkey: "like", collection: "app.bsky.feed.like" },
      ],
    });
    const res = await call("hello");
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=600");
    const body = await res.json();
    expect(body.bluesky.url).toBe("https://bsky.app/profile/francescoronel.bsky.social/post/root");
    expect(body.bluesky.comments.map((c: { uri: string }) => c.uri)).toEqual(["at://did:plc:a/app.bsky.feed.post/r1"]);
    // Newest share first; likes aren't shares
    expect(body.mentions.map((c: { uri: string }) => c.uri)).toEqual([
      "at://did:plc:c/app.bsky.feed.post/later",
      "at://did:plc:b/app.bsky.feed.post/share",
    ]);
  });

  it("uses the Bluesky post named in frontmatter", async () => {
    const calls = mockFetch();
    const body = await (await call("hello", `?bsky=${encodeURIComponent("https://bsky.app/profile/francescoronel.bsky.social/post/pinned")}`)).json();
    expect(calls.some((u) => u.includes(encodeURIComponent("at://francescoronel.bsky.social/app.bsky.feed.post/pinned")))).toBe(true);
    expect(body.bluesky.comments).toHaveLength(1);
    expect(body.mentions).toEqual([]);
  });

  it("leaves out mentions when Bluesky returns no posts", async () => {
    mockFetch({ linking: [{ did: "did:plc:b", rkey: "share" }], postsDown: true });
    expect(await (await call("hello")).json()).toEqual({ bluesky: null, mentions: [] });
  });

  it("returns an empty discussion when nothing links to the post", async () => {
    mockFetch();
    expect(await (await call("hello")).json()).toEqual({ bluesky: null, mentions: [] });
  });

  it("stays up when Bluesky and Constellation are down", async () => {
    mockFetch({ fail: true });
    const res = await call("hello", `?bsky=${encodeURIComponent("https://bsky.app/profile/x/post/y")}`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ bluesky: null, mentions: [] });
  });

  it("adds the live LinkedIn and Substack posts found through Buffer", async () => {
    mockFetch();
    bufferLinks.mockResolvedValueOnce({ linkedin: "https://www.linkedin.com/feed/update/1" });
    expect(await (await call("hello")).json()).toEqual({
      bluesky: null,
      mentions: [],
      links: { linkedin: "https://www.linkedin.com/feed/update/1" },
    });
    expect(bufferLinks).toHaveBeenCalledWith("hello");
  });
});
