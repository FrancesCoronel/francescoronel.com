// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { DiscussionComment, DiscussionResponse } from "@/lib/discussion";
import { DiscussionJumpLink, PostDiscussion, resetDiscussionCache } from "./post-discussion";

beforeEach(() => resetDiscussionCache());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function comment(i: number, extra: Partial<DiscussionComment> = {}): DiscussionComment {
  return {
    uri: `at://did:plc:a/app.bsky.feed.post/${i}`,
    url: `https://bsky.app/profile/a.bsky.social/post/${i}`,
    author: { name: `Person${i}`, handle: `p${i}.bsky.social`, isFrances: false },
    segments: [{ text: `Reply ${i} ` }, { text: "link", href: "https://example.com" }],
    createdAt: "2026-12-01T10:00:00.000Z",
    likeCount: i,
    replies: [],
    ...extra,
  };
}

function respond(data: DiscussionResponse | null) {
  const fetchMock = vi.fn(async () => (data ? Response.json(data) : new Response("", { status: 500 })));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const thread = (comments: DiscussionComment[], extra = {}) => ({
  url: "https://bsky.app/profile/f/post/root",
  likeCount: 0,
  repostCount: 0,
  replyCount: comments.length,
  comments,
  ...extra,
});

const props = { slug: "hello" };
const settle = () => new Promise((r) => setTimeout(r, 10));

describe("PostDiscussion", () => {
  it("stays hidden while the Bluesky post has no replies, even with live links", async () => {
    const fetchMock = respond({ bluesky: thread([]), mentions: [] });
    const { container } = render(
      <>
        <DiscussionJumpLink {...props} />
        <PostDiscussion {...props} links={{ linkedin: "https://www.linkedin.com/feed/update/1" }} />
      </>
    );
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/discussion/hello"));
    await settle();
    expect(container).toBeEmptyDOMElement();
    // The jump link and the section share one request
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stays hidden when the discussion fails to load", async () => {
    respond(null);
    const { container } = render(<PostDiscussion {...props} links={{ substack: "https://substack.com/@f/note/c-1" }} />);
    await settle();
    expect(container).toBeEmptyDOMElement();
    cleanup();
    resetDiscussionCache();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    const second = render(<PostDiscussion {...props} />);
    await settle();
    expect(second.container).toBeEmptyDOMElement();
  });

  it("shows other people's shares even without a thread", async () => {
    respond({ bluesky: null, mentions: [comment(7)] });
    render(
      <>
        <DiscussionJumpLink {...props} />
        <PostDiscussion {...props} />
      </>
    );
    expect(await screen.findByText("People are sharing this one on Bluesky.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Shared on Bluesky/ })).toHaveAttribute("href", "#discussion");
    expect(screen.queryByRole("link", { name: /Reply on Bluesky/ })).not.toBeInTheDocument();
  });

  it("asks for the sample discussion with ?discussion=mock and uses its links", async () => {
    window.history.replaceState(null, "", "/posts/hello?discussion=mock");
    const fetchMock = respond({ bluesky: thread([comment(1)]), mentions: [], links: { substack: "https://substack.com/@f" } });
    render(<PostDiscussion {...props} links={{ bluesky: "https://bsky.app/profile/f/post/x" }} />);
    expect(await screen.findByRole("link", { name: /Comment on Substack/ })).toHaveAttribute("href", "https://substack.com/@f");
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/discussion/hello?bsky=${encodeURIComponent("https://bsky.app/profile/f/post/x")}&mock=1`
    );
    window.history.replaceState(null, "", "/");
  });

  it("shows Bluesky replies by first name, nested replies, mentions and the platform links", async () => {
    const replies = Array.from({ length: 10 }, (_, i) => comment(i + 1));
    replies[0].replies = [comment(99, { author: { name: "Frances", handle: "francescoronel.bsky.social", isFrances: true } })];
    const fetchMock = respond({ bluesky: thread(replies, { likeCount: 12, repostCount: 1 }), mentions: [comment(50)] });
    const links = {
      bluesky: "https://bsky.app/profile/f/post/root",
      linkedin: "https://www.linkedin.com/feed/update/1",
      substack: "https://substack.com/@f/note/c-1",
    };
    render(
      <>
        <DiscussionJumpLink {...props} links={links} />
        <PostDiscussion {...props} links={links} />
      </>
    );
    expect(await screen.findByText("11 replies on Bluesky")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(`/api/discussion/hello?bsky=${encodeURIComponent(links.bluesky)}`);
    expect(screen.getByRole("link", { name: "11 replies" })).toHaveAttribute("href", "#discussion");
    expect(document.getElementById("discussion")).toBeInTheDocument();
    expect(screen.getByText("12 likes")).toBeInTheDocument();
    expect(screen.getByText("1 repost")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Reply on Bluesky/ })).toHaveAttribute("href", links.bluesky);
    expect(screen.getByRole("link", { name: /Comment on LinkedIn/ })).toHaveAttribute("href", links.linkedin);
    expect(screen.getByRole("link", { name: /Comment on Substack/ })).toHaveAttribute("href", links.substack);
    expect(screen.getByText("Author")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Person1\s*on Bluesky/ })).toHaveAttribute(
      "href",
      "https://bsky.app/profile/p1.bsky.social"
    );
    expect(screen.getByText("Shared on Bluesky by")).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Reply from Person50" })).toBeInTheDocument();
    // Only the first 8 top-level replies until "Show all"
    expect(screen.queryByRole("article", { name: "Reply from Person9" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show all 10 replies" }));
    expect(screen.getByRole("article", { name: "Reply from Person10" })).toBeInTheDocument();
    const link = screen.getAllByRole("link", { name: "link" })[0];
    expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow ugc");
  });

  it("uses singular counts, avatars, and stops indenting deep replies", async () => {
    const deep = comment(3, { createdAt: "not a date" });
    const mid = comment(2, { replies: [deep], author: { name: "Bea", handle: "b.bsky.social", avatar: "https://cdn.bsky.app/a.jpg", isFrances: false } });
    respond({ bluesky: thread([comment(1, { replies: [comment(4, { replies: [mid] })] })], { likeCount: 1, repostCount: 2 }), mentions: [] });
    const { container } = render(<PostDiscussion {...props} />);
    expect(await screen.findByText("4 replies on Bluesky")).toBeInTheDocument();
    expect(screen.getByText("1 like")).toBeInTheDocument();
    expect(screen.getByText("2 reposts")).toBeInTheDocument();
    expect(container.querySelector('img[src="https://cdn.bsky.app/a.jpg"]')).toBeInTheDocument();
    expect(container.querySelector('time[datetime="not a date"]')).toHaveTextContent("");
    cleanup();

    resetDiscussionCache();
    respond({ bluesky: thread([comment(1)]), mentions: [] });
    render(
      <>
        <DiscussionJumpLink {...props} />
        <PostDiscussion {...props} />
      </>
    );
    expect(await screen.findByText("1 reply on Bluesky")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "1 reply" })).toBeInTheDocument();
  });

  it("waits for the browser to be idle, and cancels if the page goes away first", async () => {
    let idle: () => void = () => {};
    const cancel = vi.fn();
    vi.stubGlobal("requestIdleCallback", (cb: () => void) => {
      idle = cb;
      return 7;
    });
    vi.stubGlobal("cancelIdleCallback", cancel);
    const fetchMock = respond({ bluesky: thread([comment(1)]), mentions: [] });
    const { unmount } = render(<PostDiscussion {...props} />);
    expect(fetchMock).not.toHaveBeenCalled();
    idle();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("1 reply on Bluesky")).toBeInTheDocument();
    unmount();
    expect(cancel).toHaveBeenCalledWith(7);
  });
});
