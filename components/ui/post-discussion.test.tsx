// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { DiscussionComment, DiscussionResponse } from "@/lib/discussion";
import { PostDiscussion } from "./post-discussion";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function comment(i: number, extra: Partial<DiscussionComment> = {}): DiscussionComment {
  return {
    uri: `at://did:plc:a/app.bsky.feed.post/${i}`,
    url: `https://bsky.app/profile/a.bsky.social/post/${i}`,
    author: { handle: `p${i}.bsky.social`, displayName: `Person ${i}`, isFrances: false },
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

const props = { slug: "hello", title: "Hello", url: "https://francescoronel.com/posts/hello" };

describe("PostDiscussion", () => {
  it("offers share links when nobody has discussed the post", async () => {
    const fetchMock = respond({ bluesky: null, mentions: [] });
    render(<PostDiscussion {...props} />);
    expect(screen.getByRole("heading", { name: /Join the Conversation/ })).toBeInTheDocument();
    expect(await screen.findByText(/Nobody has started a thread/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/discussion/hello");
    expect(screen.getByRole("link", { name: /Share on Bluesky/ })).toHaveAttribute("href", expect.stringContaining("bsky.app/intent/compose"));
    expect(screen.getByRole("link", { name: /Share on LinkedIn/ })).toHaveAttribute("href", expect.stringContaining("share-offsite"));
    expect(screen.queryByRole("link", { name: /Substack/ })).not.toBeInTheDocument();
  });

  it("shows Bluesky replies, nested replies, mentions and the platform links", async () => {
    const replies = Array.from({ length: 10 }, (_, i) => comment(i + 1));
    replies[0].replies = [comment(99, { author: { handle: "francescoronel.bsky.social", displayName: "Frances", isFrances: true } })];
    const fetchMock = respond({
      bluesky: { url: "https://bsky.app/profile/f/post/root", likeCount: 12, repostCount: 1, replyCount: 11, comments: replies },
      mentions: [comment(50)],
    });
    render(
      <PostDiscussion
        {...props}
        links={{
          bluesky: "https://bsky.app/profile/f/post/root",
          linkedin: "https://www.linkedin.com/feed/update/1",
          substack: "https://substack.com/@f/note/c-1",
        }}
      />
    );
    expect(await screen.findByText("11 replies on Bluesky")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(`/api/discussion/hello?bsky=${encodeURIComponent("https://bsky.app/profile/f/post/root")}`);
    expect(screen.getByText("12 likes")).toBeInTheDocument();
    expect(screen.getByText("1 repost")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Reply on Bluesky/ })).toHaveAttribute("href", "https://bsky.app/profile/f/post/root");
    expect(screen.getByRole("link", { name: /Comment on LinkedIn/ })).toHaveAttribute("href", "https://www.linkedin.com/feed/update/1");
    expect(screen.getByRole("link", { name: /Comment on Substack/ })).toHaveAttribute("href", "https://substack.com/@f/note/c-1");
    expect(screen.getByText("Author")).toBeInTheDocument();
    expect(screen.getByText("Shared on Bluesky by")).toBeInTheDocument();
    expect(screen.getByRole("article", { name: "Reply from Person 50" })).toBeInTheDocument();
    // Only the first 8 top-level replies until "Show all"
    expect(screen.queryByRole("article", { name: "Reply from Person 9" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show all 10 replies" }));
    expect(screen.getByRole("article", { name: "Reply from Person 10" })).toBeInTheDocument();
    const link = screen.getAllByRole("link", { name: "link" })[0];
    expect(link).toHaveAttribute("rel", "noopener noreferrer nofollow ugc");
  });

  it("keeps the links when the discussion fails to load", async () => {
    respond(null);
    render(<PostDiscussion {...props} />);
    expect(await screen.findByRole("link", { name: /Share on Bluesky/ })).toBeInTheDocument();
    await vi.waitFor(() => expect(document.querySelector("[aria-busy=true]")).toBeNull());
    expect(screen.queryByText(/replies on Bluesky/)).not.toBeInTheDocument();
  });

  it("uses singular counts, avatars, and stops indenting deep replies", async () => {
    const deep = comment(3, { createdAt: "not a date" });
    const mid = comment(2, { replies: [deep], author: { handle: "b.bsky.social", displayName: "Bea", avatar: "https://cdn.bsky.app/a.jpg", isFrances: false } });
    respond({
      bluesky: { url: "https://bsky.app/profile/f/post/root", likeCount: 1, repostCount: 2, replyCount: 1, comments: [comment(1, { replies: [comment(4, { replies: [mid] })] })] },
      mentions: [],
    });
    const { container } = render(<PostDiscussion {...props} />);
    expect(await screen.findByText("4 replies on Bluesky")).toBeInTheDocument();
    expect(screen.getByText("1 like")).toBeInTheDocument();
    expect(screen.getByText("2 reposts")).toBeInTheDocument();
    expect(container.querySelector('img[src="https://cdn.bsky.app/a.jpg"]')).toBeInTheDocument();
    expect(container.querySelector('time[datetime="not a date"]')).toHaveTextContent("");
    cleanup();

    respond({ bluesky: { url: "https://bsky.app/x", likeCount: 0, repostCount: 0, replyCount: 1, comments: [comment(1)] }, mentions: [] });
    render(<PostDiscussion {...props} />);
    expect(await screen.findByText("1 reply on Bluesky")).toBeInTheDocument();
  });

  it("waits until the section is near the screen to load", async () => {
    let callback: IntersectionObserverCallback = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IntersectionObserverCallback) {
          callback = cb;
        }
        observe() {}
        disconnect = disconnect;
      }
    );
    const fetchMock = respond({ bluesky: null, mentions: [] });
    const { unmount } = render(<PostDiscussion {...props} />);
    const fire = (isIntersecting: boolean) =>
      act(() => callback([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver));

    fire(false);
    expect(fetchMock).not.toHaveBeenCalled();
    fire(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalled();
    expect(await screen.findByText(/Nobody has started a thread/)).toBeInTheDocument();
    unmount();
  });
});
