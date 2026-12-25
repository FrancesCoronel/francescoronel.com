import { describe, expect, it } from "vitest";
import { getAllPosts } from "./content";
import {
  BLUESKY_DID,
  atUriToBlueskyUrl,
  blueskyUrlToAtUri,
  countComments,
  firstName,
  discussionLinks,
  isPlatformUrl,
  postUrlVariants,
  textSegments,
  threadToDiscussion,
  toComment,
  type BskyThreadResponse,
} from "./discussion";

const post = (uri: string, extra: Record<string, unknown> = {}) => ({
  uri,
  author: { did: "did:plc:someone", handle: "someone.bsky.social", displayName: "Some One" },
  record: { text: "hello", createdAt: "2026-12-01T10:00:00.000Z" },
  likeCount: 0,
  ...extra,
});
const node = (p: ReturnType<typeof post>, replies: unknown[] = []) => ({
  $type: "app.bsky.feed.defs#threadViewPost",
  post: p,
  replies,
});

describe("discussion links", () => {
  it("keeps only https URLs on each platform's own domain", () => {
    expect(isPlatformUrl("bluesky", "https://bsky.app/profile/a/post/b")).toBe(true);
    expect(isPlatformUrl("bluesky", "http://bsky.app/profile/a/post/b")).toBe(false);
    expect(isPlatformUrl("linkedin", "https://www.linkedin.com/posts/x")).toBe(true);
    expect(isPlatformUrl("linkedin", "https://lnkd.in/abc")).toBe(true);
    expect(isPlatformUrl("linkedin", "https://linkedin.com.evil.example/x")).toBe(false);
    expect(isPlatformUrl("substack", "https://substack.com/@frances/note/c-1")).toBe(true);
    expect(isPlatformUrl("substack", "https://frances.substack.com/p/x")).toBe(true);
    expect(isPlatformUrl("substack", "javascript:alert(1)")).toBe(false);
    expect(isPlatformUrl("substack", 42)).toBe(false);
  });

  it("builds { discussion } from frontmatter, or nothing", () => {
    expect(discussionLinks({})).toEqual({});
    expect(discussionLinks({ bluesky: "nope" })).toEqual({});
    expect(discussionLinks({ linkedin: "https://www.linkedin.com/feed/update/1", substack: "https://x.substack.com/p/y" })).toEqual({
      discussion: { linkedin: "https://www.linkedin.com/feed/update/1", substack: "https://x.substack.com/p/y" },
    });
  });

  it("every post's share links are valid", () => {
    for (const p of getAllPosts()) {
      if (p.discussion?.bluesky) expect(blueskyUrlToAtUri(p.discussion.bluesky), p.slug).not.toBeNull();
    }
  });
});

describe("Bluesky URLs", () => {
  it("converts between bsky.app URLs and at:// URIs", () => {
    expect(blueskyUrlToAtUri("https://bsky.app/profile/francescoronel.bsky.social/post/3abc")).toBe(
      "at://francescoronel.bsky.social/app.bsky.feed.post/3abc"
    );
    expect(blueskyUrlToAtUri("https://www.bsky.app/profile/a.bsky.social/post/3abc?ref=share#x")).toBe(
      "at://a.bsky.social/app.bsky.feed.post/3abc"
    );
    expect(blueskyUrlToAtUri("https://bsky.app/profile/x")).toBeNull();
    expect(blueskyUrlToAtUri("https://evil.example/profile/a/post/b")).toBeNull();
    expect(atUriToBlueskyUrl("at://did:plc:a/app.bsky.feed.post/3x", "a.bsky.social")).toBe(
      "https://bsky.app/profile/a.bsky.social/post/3x"
    );
    expect(atUriToBlueskyUrl("garbage")).toBe("https://bsky.app");
  });

  it("lists the URL forms people paste", () => {
    expect(postUrlVariants("hello")).toEqual([
      "https://francescoronel.com/posts/hello",
      "https://francescoronel.com/posts/hello/",
      "https://www.francescoronel.com/posts/hello",
      "https://www.francescoronel.com/posts/hello/",
    ]);
  });

});

describe("textSegments", () => {
  it("links facets by UTF-8 byte offsets, emoji included", () => {
    const text = "👋🏽 hi @ana.bsky.social see example.com #ai";
    const bytes = (s: string) => new TextEncoder().encode(s).length;
    const at = (s: string) => bytes(text.slice(0, text.indexOf(s)));
    const facets = [
      { index: { byteStart: at("@ana"), byteEnd: at("@ana") + bytes("@ana.bsky.social") }, features: [{ $type: "app.bsky.richtext.facet#mention", did: "did:plc:ana" }] },
      { index: { byteStart: at("example"), byteEnd: at("example") + bytes("example.com") }, features: [{ $type: "app.bsky.richtext.facet#link", uri: "https://example.com" }] },
      { index: { byteStart: at("#ai"), byteEnd: bytes(text) }, features: [{ $type: "app.bsky.richtext.facet#tag", tag: "ai" }] },
    ];
    expect(textSegments(text, facets)).toEqual([
      { text: "👋🏽 hi " },
      { text: "@ana.bsky.social", href: "https://bsky.app/profile/did:plc:ana" },
      { text: " see " },
      { text: "example.com", href: "https://example.com" },
      { text: " " },
      { text: "#ai", href: "https://bsky.app/hashtag/ai" },
    ]);
  });

  it("ignores unsafe links and broken facets", () => {
    const facets = [
      { index: { byteStart: 0, byteEnd: 5 }, features: [{ $type: "app.bsky.richtext.facet#link", uri: "javascript:x" }] },
      { index: { byteStart: 3, byteEnd: 99 }, features: [{ $type: "app.bsky.richtext.facet#link", uri: "https://x.com" }] },
    ];
    expect(textSegments("click here", facets)).toEqual([{ text: "click" }, { text: " here" }]);
    const overlapping = [
      { index: { byteStart: 0, byteEnd: 5 }, features: [{ $type: "app.bsky.richtext.facet#link", uri: "https://a.com" }] },
      { index: { byteStart: 2, byteEnd: 7 }, features: [{ $type: "app.bsky.richtext.facet#link", uri: "https://b.com" }] },
    ];
    expect(textSegments("click here", overlapping)).toEqual([{ text: "click", href: "https://a.com" }, { text: " here" }]);
  });
});

describe("threadToDiscussion", () => {
  it("returns null for a missing or blocked root", () => {
    expect(threadToDiscussion({})).toBeNull();
    expect(threadToDiscussion({ thread: { $type: "app.bsky.feed.defs#notFoundPost" } })).toBeNull();
  });

  it("sorts top replies by likes, nests replies by date, and drops hidden ones", () => {
    const res: BskyThreadResponse = {
      thread: node(post(`at://${BLUESKY_DID}/app.bsky.feed.post/root`, {
        author: { did: BLUESKY_DID, handle: "francescoronel.bsky.social" },
        likeCount: 9,
        repostCount: 2,
        replyCount: 5,
      }), [
        node(post("at://a/app.bsky.feed.post/1", { likeCount: 1 }), [
          node(post("at://b/app.bsky.feed.post/1b", { record: { text: "later", createdAt: "2026-12-03T00:00:00Z" } })),
          node(post("at://b/app.bsky.feed.post/1a", {
            author: { did: BLUESKY_DID, handle: "francescoronel.bsky.social" },
            record: { text: "earlier", createdAt: "2026-12-02T00:00:00Z" },
          })),
        ]),
        node(post("at://a/app.bsky.feed.post/2", { likeCount: 4 })),
        node(post("at://a/app.bsky.feed.post/hidden")),
        node(post("at://a/app.bsky.feed.post/labeled", { labels: [{ val: "porn" }] })),
        node(post("at://a/app.bsky.feed.post/empty", { record: { text: "  " } })),
        { $type: "app.bsky.feed.defs#blockedPost" },
      ]) as never,
      threadgate: { record: { hiddenReplies: ["at://a/app.bsky.feed.post/hidden"] } },
    };
    const d = threadToDiscussion(res)!;
    expect(d.url).toBe(`https://bsky.app/profile/francescoronel.bsky.social/post/root`);
    expect([d.likeCount, d.repostCount, d.replyCount]).toEqual([9, 2, 5]);
    expect(d.comments.map((c) => c.uri)).toEqual(["at://a/app.bsky.feed.post/2", "at://a/app.bsky.feed.post/1"]);
    const nested = d.comments[1].replies;
    expect(nested.map((c) => c.segments[0].text)).toEqual(["earlier", "later"]);
    expect(nested[0].author.isFrances).toBe(true);
    expect(nested[1].author.isFrances).toBe(false);
    expect(countComments(d.comments)).toBe(4);
  });

  it("keeps only the first name, falling back to the handle", () => {
    const c = toComment(post("at://a/app.bsky.feed.post/1", { author: { did: "did:plc:x", handle: "x.bsky.social", displayName: "  ✨ María José Sánchez" } }))!;
    expect(c.author).toEqual({ name: "María", handle: "x.bsky.social", avatar: undefined, isFrances: false });
    expect(firstName(" ", "devon.example.com")).toBe("devon");
    expect(firstName(undefined, "sam.bsky.social")).toBe("sam");
  });
  it("keeps going when fields are missing", () => {
    expect(atUriToBlueskyUrl("at://did:plc:a/app.bsky.feed.post/3x")).toBe("https://bsky.app/profile/did:plc:a/post/3x");
    const indexed = toComment(post("at://a/app.bsky.feed.post/1", { record: { text: "hi" }, indexedAt: "2026-12-05T00:00:00Z" }))!;
    expect(indexed.createdAt).toBe("2026-12-05T00:00:00Z");
    expect(toComment(post("at://a/app.bsky.feed.post/2", { record: { text: "hi" } }))!.createdAt).toBe("");

    const bare = threadToDiscussion({ thread: { $type: "app.bsky.feed.defs#threadViewPost", post: { uri: "at://a/app.bsky.feed.post/r", author: { did: "did:plc:a", handle: "a" }, record: { text: "root" } } } })!;
    expect([bare.likeCount, bare.repostCount, bare.replyCount, bare.comments]).toEqual([0, 0, 0, []]);
  });

  it("breaks like ties by date and stops nesting past six levels", () => {
    let deep: ReturnType<typeof node> = node(post("at://a/app.bsky.feed.post/d8"));
    for (let i = 7; i >= 1; i--) deep = node(post(`at://a/app.bsky.feed.post/d${i}`), [deep]);
    const d = threadToDiscussion({
      thread: node(post("at://a/app.bsky.feed.post/root"), [
        node(post("at://a/app.bsky.feed.post/new", { likeCount: 2, record: { text: "new", createdAt: "2026-12-02T00:00:00Z" } })),
        node(post("at://a/app.bsky.feed.post/old", { likeCount: 2, record: { text: "old", createdAt: "2026-12-01T00:00:00Z" } })),
        deep,
      ]) as never,
    })!;
    expect(d.comments.slice(0, 2).map((c) => c.segments[0].text)).toEqual(["old", "new"]);
    // d1 through d6 are kept; d7 and below are cut
    expect(countComments(d.comments)).toBe(8);
  });
});
