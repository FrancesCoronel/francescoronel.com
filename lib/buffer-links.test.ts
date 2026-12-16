import { afterEach, describe, expect, it, vi } from "vitest";
import { BUFFER_API, SENT_POSTS, bufferDiscussionLinks, linksBySlug } from "./buffer-links";

const LI = "https://www.linkedin.com/feed/update/urn:li:share:1";
const LI_LATER = "https://www.linkedin.com/feed/update/urn:li:share:2";
const SS = "https://substack.com/@francescoronel/note/c-1";

const sent = [
  { text: "Again! https://francescoronel.com/posts/hello", channelService: "linkedin", externalLink: LI_LATER, sentAt: "2026-12-12T00:00:00Z" },
  { text: "New post\n\nhttps://www.francescoronel.com/posts/hello", channelService: "linkedin", externalLink: LI, sentAt: "2026-12-10T00:00:00Z" },
  { text: "Note https://www.francescoronel.com/posts/hello and https://francescoronel.com/posts/other-post", channelService: "substack", externalLink: SS, sentAt: "2026-12-11T00:00:00Z" },
  { text: "No link here", channelService: "linkedin", externalLink: "https://www.linkedin.com/feed/update/3", sentAt: "2026-12-09T00:00:00Z" },
  { text: "https://francescoronel.com/posts/hello", channelService: "linkedin", externalLink: null, sentAt: null },
  { text: "https://francescoronel.com/posts/hello", channelService: "substack", externalLink: "https://evil.example.com/x" },
  { text: "https://francescoronel.com/posts/hello", channelService: "bluesky", externalLink: "https://bsky.app/profile/a/post/b" },
  { text: null, channelService: null, externalLink: null },
  { text: null, channelService: "LinkedIn", externalLink: "https://www.linkedin.com/feed/update/4" },
];

describe("linksBySlug", () => {
  it("maps each blog post to its first live LinkedIn and Substack share", () => {
    expect(linksBySlug(sent)).toEqual({
      hello: { linkedin: LI, substack: SS },
      "other-post": { substack: SS },
    });
  });
});

describe("bufferDiscussionLinks", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  function stubBuffer(respond: (query: string, variables: Record<string, unknown>) => Response) {
    const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).toBe(BUFFER_API);
      expect(init.headers).toMatchObject({ Authorization: "Bearer key" });
      expect(init).toMatchObject({ cache: "force-cache", next: { revalidate: 3600 } });
      const { query, variables } = JSON.parse(String(init.body));
      return respond(query, variables);
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("does nothing without an API key", async () => {
    vi.stubEnv("BUFFER_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await bufferDiscussionLinks("hello")).toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads the latest sent posts of every organization", async () => {
    vi.stubEnv("BUFFER_API_KEY", "key");
    const fetchMock = stubBuffer((query, variables) => {
      if (query.includes("account")) return Response.json({ data: { account: { organizations: [{ id: "org1" }, { id: "org2" }] } } });
      expect(variables).toEqual({ orgId: expect.any(String), first: SENT_POSTS });
      expect(query).toContain("status: [sent]");
      if (variables.orgId === "org2") return Response.json({ data: { posts: { edges: null } } });
      return Response.json({ data: { posts: { edges: sent.map((node) => ({ node })) } } });
    });
    expect(await bufferDiscussionLinks("hello")).toEqual({ linkedin: LI, substack: SS });
    expect(await bufferDiscussionLinks("not-shared")).toEqual({});
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it("gives up quietly when Buffer fails", async () => {
    vi.stubEnv("BUFFER_API_KEY", "key");
    stubBuffer(() => Response.json({ errors: [{ message: "Unauthorized" }] }, { status: 401 }));
    expect(await bufferDiscussionLinks("hello")).toEqual({});
    stubBuffer(() => Response.json({}));
    expect(await bufferDiscussionLinks("hello")).toEqual({});
  });
});
