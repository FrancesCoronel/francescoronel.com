"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SectionHeader } from "@/components/ui/section-header";
import {
  countComments,
  type DiscussionComment,
  type DiscussionResponse,
  type TextSegment,
} from "@/lib/discussion";
import type { DiscussionLinks } from "@/lib/types";

/** Top-level replies shown before "Show all" */
const INITIAL_COMMENTS = 8;
/** The section's anchor, for the jump link at the top of the post */
export const DISCUSSION_ID = "discussion";
/** Replies to replies line up with their parent instead of indenting again, so threads stay readable on a phone */
const MAX_INDENT = 1;

// ── Data ─────────────────────────────────────────────────────────────

/** One request per page: the jump link at the top and the section at the bottom share it */
const requests = new Map<string, Promise<DiscussionResponse | null>>();

/** For tests */
export function resetDiscussionCache() {
  requests.clear();
}

function discussionUrl(slug: string, bluesky?: string) {
  const params = new URLSearchParams();
  if (bluesky) params.set("bsky", bluesky);
  // `?discussion=mock` previews the section with sample replies (not in production)
  if (new URLSearchParams(window.location.search).get("discussion") === "mock") params.set("mock", "1");
  const qs = params.size > 0 ? `?${params}` : "";
  return `/api/discussion/${slug}${qs}`;
}

function loadDiscussion(url: string) {
  let request = requests.get(url);
  if (!request) {
    request = fetch(url)
      .then((res) => (res.ok ? (res.json() as Promise<DiscussionResponse>) : null))
      .catch(() => null);
    requests.set(url, request);
  }
  return request;
}

/**
 * The post's Bluesky discussion, fetched once the browser is idle so it never
 * competes with the post itself. Null until it loads, or if it fails.
 */
function useDiscussion(slug: string, bluesky?: string) {
  const [data, setData] = useState<DiscussionResponse | null>(null);
  useEffect(() => {
    let cancelled = false;
    const url = discussionUrl(slug, bluesky);
    const start = () => loadDiscussion(url).then((d) => !cancelled && setData(d));
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(start, { timeout: 2000 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const id = window.setTimeout(start, 1);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [slug, bluesky]);
  return data;
}

// ── Icons ────────────────────────────────────────────────────────────

const iconClass = "h-4 w-4 shrink-0 fill-current";

function BlueskyIcon() {
  return (
    <svg className={iconClass} viewBox="0 0 568 501" aria-hidden="true">
      <path d="M123.121 33.664C188.241 82.553 258.281 181.68 284 234.873c25.719-53.192 95.759-152.32 160.879-201.209C491.866-1.611 568-28.906 568 57.947c0 17.346-9.945 145.713-15.778 166.555-20.275 72.453-94.155 90.933-159.875 79.748C507.222 323.8 536.444 388.56 473.333 453.32c-119.86 122.992-172.272-30.859-185.702-70.281-2.462-7.227-3.614-10.608-3.631-7.733-.017-2.875-1.169.506-3.631 7.733-13.43 39.422-65.842 193.273-185.702 70.281-63.111-64.76-33.889-129.52 80.654-149.07-65.72 11.185-139.6-7.295-159.875-79.748C9.945 203.66 0 75.293 0 57.947 0-28.906 76.134-1.611 123.121 33.664Z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg className={iconClass} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function SubstackIcon() {
  return (
    <svg className={iconClass} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  );
}

// ── Pieces ───────────────────────────────────────────────────────────

const pillClass =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface-raised px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-horchata-700 hover:text-horchata-700 dark:hover:border-accent-light dark:hover:text-accent-light";

function PlatformLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={pillClass}>
      {icon}
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function Segments({ segments }: { segments: TextSegment[] }) {
  return (
    <>
      {segments.map((s, i) =>
        s.href ? (
          <a
            key={i}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className="break-words text-horchata-700 underline decoration-1 underline-offset-2 hover:text-horchata-800 dark:text-horchata-400 dark:hover:text-horchata-300"
          >
            {s.text}
          </a>
        ) : (
          <span key={i}>{s.text}</span>
        )
      )}
    </>
  );
}

function shortDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function Avatar({ src, name, small = false }: { src?: string; name: string; small?: boolean }) {
  const size = small ? "h-8 w-8" : "h-10 w-10";
  if (src) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- Bluesky's CDN, loaded only once someone scrolls here */
      <img
        src={src}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        decoding="async"
        className={`${size} shrink-0 rounded-full bg-horchata-100 object-cover dark:bg-navy-700`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-horchata-100 text-sm font-bold text-horchata-800 dark:bg-navy-700 dark:text-horchata-200`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function Comment({ comment, depth }: { comment: DiscussionComment; depth: number }) {
  const { author } = comment;
  return (
    <li>
      <article className={depth > 0 ? "flex gap-2 sm:gap-3" : "flex gap-3"} aria-label={`Reply from ${author.name}`}>
        <Avatar src={author.avatar} name={author.name} small={depth > 0} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
            <a
              href={`https://bsky.app/profile/${author.handle}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="min-w-0 break-words font-semibold text-ink hover:underline"
            >
              {author.name}
              <span className="sr-only"> on Bluesky (opens in a new tab)</span>
            </a>
            {author.isFrances && (
              <span className="rounded-full bg-horchata-100 px-2 py-0.5 text-xs font-semibold text-horchata-800 dark:bg-navy-700 dark:text-horchata-100">
                Author
              </span>
            )}
          </p>
          <p className="mt-1 whitespace-pre-line break-words text-base leading-relaxed text-navy-800 dark:text-horchata-200">
            <Segments segments={comment.segments} />
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
            <a
              href={comment.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="hover:text-horchata-700 hover:underline dark:hover:text-accent-light"
            >
              <time dateTime={comment.createdAt}>{shortDate(comment.createdAt)}</time>
              <span className="sr-only">, view on Bluesky</span>
            </a>
            {comment.likeCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <HeartIcon />
                {comment.likeCount}
                <span className="sr-only">{comment.likeCount === 1 ? " like" : " likes"}</span>
              </span>
            )}
          </p>
          {comment.replies.length > 0 && (
            <ol
              className={
                depth < MAX_INDENT
                  ? "mt-4 space-y-5 border-l-2 border-horchata-200 pl-3 sm:pl-4 dark:border-navy-700"
                  : "mt-4 space-y-5"
              }
            >
              {comment.replies.map((reply) => (
                <Comment key={reply.uri} comment={reply} depth={depth + 1} />
              ))}
            </ol>
          )}
        </div>
      </article>
    </li>
  );
}

// ── Section ──────────────────────────────────────────────────────────

function summarize(data: DiscussionResponse | null) {
  const comments = data?.bluesky?.comments ?? [];
  return { comments, total: countComments(comments), mentions: data?.mentions ?? [] };
}

/**
 * "💬 11 replies" next to the date at the top of a post, jumping down to the
 * discussion. Shows only once there's something to jump to.
 */
export function DiscussionJumpLink({ slug, links = {} }: { slug: string; links?: DiscussionLinks }) {
  const { total, mentions } = summarize(useDiscussion(slug, links.bluesky));
  if (total === 0 && mentions.length === 0) return null;
  return (
    <>
      <span aria-hidden="true">&middot;</span>
      <a
        href={`#${DISCUSSION_ID}`}
        className="font-medium text-horchata-700 hover:text-horchata-800 hover:underline dark:text-horchata-400 dark:hover:text-horchata-300"
      >
        <span aria-hidden="true">💬 </span>
        {total === 0 ? "Shared on Bluesky" : total === 1 ? "1 reply" : `${total} replies`}
      </a>
    </>
  );
}

/**
 * "Join the conversation" under a blog post: replies to the Bluesky post that
 * shared it, and other people's shares. Hidden until there's at least one.
 * LinkedIn and Substack have no public comments API, so they show as links,
 * and only once the post's `linkedin` / `substack` frontmatter points at the live post.
 */
export function PostDiscussion({ slug, links = {} }: { slug: string; links?: DiscussionLinks }) {
  const data = useDiscussion(slug, links.bluesky);
  const [showAll, setShowAll] = useState(false);

  const { comments, total, mentions } = summarize(data);
  // No replies and no shares yet: nothing to show
  if (total === 0 && mentions.length === 0) return null;

  // Frontmatter wins over the links found through Buffer
  const shown = { ...data?.links, ...links };
  const thread = data?.bluesky ?? null;
  const blueskyUrl = thread?.url ?? shown.bluesky;
  const visible = showAll ? comments : comments.slice(0, INITIAL_COMMENTS);
  const hasLinks = Boolean(blueskyUrl || shown.linkedin || shown.substack);

  return (
    <section id={DISCUSSION_ID} aria-labelledby="discussion-heading" className="mt-10">
      <SectionHeader id="discussion-heading" label="Discussion" title="Join the Conversation 💬" size="sm" />
      <p className="mt-3 text-base leading-relaxed text-ink-muted">
        {hasLinks
          ? "I share every post on social. Replies from Bluesky show up right here, so jump in wherever you follow me."
          : "People are sharing this one on Bluesky."}
      </p>

      {hasLinks && (
        <div className="mt-5 flex flex-wrap gap-3">
          {blueskyUrl && (
            <PlatformLink href={blueskyUrl} icon={<BlueskyIcon />}>
              Reply on Bluesky
            </PlatformLink>
          )}
          {shown.linkedin && (
            <PlatformLink href={shown.linkedin} icon={<LinkedInIcon />}>
              Comment on LinkedIn
            </PlatformLink>
          )}
          {shown.substack && (
            <PlatformLink href={shown.substack} icon={<SubstackIcon />}>
              Comment on Substack
            </PlatformLink>
          )}
        </div>
      )}

      {thread && total > 0 && (
        <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <BlueskyIcon />
            {total === 1 ? "1 reply" : `${total} replies`} on Bluesky
          </span>
          {thread.likeCount > 0 && <span>{thread.likeCount === 1 ? "1 like" : `${thread.likeCount} likes`}</span>}
          {thread.repostCount > 0 && (
            <span>{thread.repostCount === 1 ? "1 repost" : `${thread.repostCount} reposts`}</span>
          )}
        </p>
      )}

      {comments.length > 0 && (
        <ol className="mt-6 space-y-6">
          {visible.map((c) => (
            <Comment key={c.uri} comment={c} depth={0} />
          ))}
        </ol>
      )}

      {comments.length > INITIAL_COMMENTS && !showAll && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-6 text-sm font-semibold text-horchata-700 hover:text-horchata-800 hover:underline dark:text-horchata-400 dark:hover:text-horchata-300"
        >
          Show all {comments.length} replies
        </button>
      )}

      {mentions.length > 0 && (
        <div className="mt-8">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Shared on Bluesky by</p>
          <ol className="mt-4 space-y-6">
            {mentions.map((m) => (
              <Comment key={m.uri} comment={m} depth={0} />
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
