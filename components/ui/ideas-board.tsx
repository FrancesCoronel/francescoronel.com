"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import {
  IDEA_KINDS,
  IDEA_TOPICS,
  KIND_LABELS,
  TOPIC_LABELS,
  type Idea,
  type IdeaKind,
  type IdeaTopic,
} from "@/lib/ideas";
import { trackEvent } from "@/lib/analytics";
import styles from "./ideas-board.module.css";

/** Each kind gets one of the status hues, so the colors follow the palette and flip with dark mode */
const KIND_TONES: Record<IdeaKind, BadgeTone> = {
  story: "info",
  startup: "warning",
  post: "success",
  talk: "danger",
};

const KIND_STRIPES: Record<IdeaKind, string> = {
  story: "border-t-info",
  startup: "border-t-warning",
  post: "border-t-success",
  talk: "border-t-danger",
};

/** A small, repeating set of tilts so the board looks pinned up by hand */
/** Phones show this many cards at first, and this many more per "Show more" tap */
const PHONE_PAGE = 12;

/** Blurbs longer than this get cut to three lines on phones, with a Read more button */
const LONG_BLURB = 110;

const TILTS = ["-1.2deg", "0.8deg", "-0.4deg", "1.3deg", "-0.9deg", "0.5deg"];

const chipBase =
  "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold sm:px-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const chipOn = "border-brand-fill bg-brand-fill text-on-brand";
const chipOff =
  "border-line bg-surface-raised text-ink hover:border-brand hover:text-brand";

function matches(idea: Idea, q: string) {
  if (!q) return true;
  const haystack = [
    idea.title,
    idea.blurb ?? "",
    KIND_LABELS[idea.kind].singular,
    ...idea.topics.map((t) => TOPIC_LABELS[t]),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

export function IdeasBoard({ ideas }: { ideas: Idea[] }) {
  const [kind, setKind] = useState<IdeaKind | "all">("all");
  const [topic, setTopic] = useState<IdeaTopic | "all">("all");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [rolls, setRolls] = useState(0);
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [phoneShown, setPhoneShown] = useState(PHONE_PAGE);

  function toggleExpanded(slug: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  const q = search.trim().toLowerCase();
  const visible = useMemo(
    () =>
      ideas.filter(
        (idea) =>
          (kind === "all" || idea.kind === kind) &&
          (topic === "all" || idea.topics.includes(topic)) &&
          matches(idea, q),
      ),
    [ideas, kind, topic, q],
  );

  // Each chip counts the ideas it would show, given the other filter and the search
  const kindCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const idea of ideas) {
      if ((topic === "all" || idea.topics.includes(topic)) && matches(idea, q)) {
        counts[idea.kind] = (counts[idea.kind] ?? 0) + 1;
      }
    }
    return counts;
  }, [ideas, topic, q]);

  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const idea of ideas) {
      if ((kind === "all" || idea.kind === kind) && matches(idea, q)) {
        for (const t of idea.topics) counts[t] = (counts[t] ?? 0) + 1;
      }
    }
    return counts;
  }, [ideas, kind, q]);

  const allCount = Object.values(kindCounts).reduce((a, b) => a + b, 0);
  const kindsHere = IDEA_KINDS.filter((k) => ideas.some((i) => i.kind === k));
  // A chip with nothing to show is hidden, unless it is the one picked
  const shownKinds = kindsHere.filter((k) => kindCounts[k] || kind === k);
  const shownTopics = IDEA_TOPICS.filter((t) => topicCounts[t] || topic === t);

  // Bring the picked card into view once it has rendered
  useEffect(() => {
    const el = picked ? cardRefs.current.get(picked) : undefined;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView?.({ behavior: reduce ? "auto" : "smooth", block: "center" });
    el.focus({ preventScroll: true });
  }, [picked, rolls]);

  function surprise() {
    // The button is disabled when nothing is visible, so the pool is never empty
    const pool = visible.length > 1 ? visible.filter((i) => i.slug !== picked) : visible;
    const idea = pool[Math.floor(Math.random() * pool.length)];
    // On phones, reveal the cards down to the pick so it can scroll into view
    setPhoneShown((n) => Math.max(n, visible.indexOf(idea) + 1));
    setPicked(idea.slug);
    setRolls((n) => n + 1);
    trackEvent("idea_surprise", { idea: idea.slug, kind: idea.kind });
  }

  // After a filter tap, bring the top of the results back into view if it scrolled away
  const resultsRef = useRef<HTMLParagraphElement>(null);
  const jumpRef = useRef(false);
  useEffect(() => {
    if (!jumpRef.current) return;
    jumpRef.current = false;
    // The results line always renders, so the ref is set by the time this runs
    const el = resultsRef.current as HTMLParagraphElement;
    if (el.getBoundingClientRect().top < 0) {
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView?.({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }, [kind, topic]);

  function pickKind(next: IdeaKind | "all") {
    jumpRef.current = true;
    setKind(next);
  }

  function pickTopic(next: IdeaTopic | "all") {
    jumpRef.current = true;
    setTopic(next);
  }

  function clearFilters() {
    setKind("all");
    setTopic("all");
    setSearch("");
  }

  const pickedIdea = picked ? ideas.find((i) => i.slug === picked) : undefined;

  return (
    <div>
      <div className="flex items-end gap-3 md:justify-between">
        <div className="min-w-0 flex-1 md:max-w-sm">
          <label htmlFor="ideas-search" className="text-sm font-semibold text-ink">
            Search ideas
          </label>
          <input
            id="ideas-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Try “AI”"
            className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-surface-raised px-4 py-2 text-base text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          />
        </div>
        <button
          type="button"
          onClick={surprise}
          disabled={visible.length === 0}
          data-track="Ideas surprise me"
          aria-label="Surprise me"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-fill px-4 py-2 text-base font-bold sm:px-6 sm:py-3 text-on-brand transition-colors hover:bg-brand-fill-hover disabled:opacity-50"
        >
          <span key={rolls} aria-hidden="true" className={rolls > 0 ? styles.rolling : undefined}>
            🎲
          </span>
          <span>
            Surprise<span className="hidden sm:inline"> me</span>
          </span>
        </button>
      </div>

      <div className="mt-6 space-y-3">
        <div role="group" aria-labelledby="ideas-kind-label" className="flex flex-wrap items-center gap-2">
          <span id="ideas-kind-label" className="w-full text-xs font-bold uppercase tracking-widest text-ink-muted">
            Kind
          </span>
          <button
            type="button"
            aria-pressed={kind === "all"}
            onClick={() => pickKind("all")}
            className={`${chipBase} ${kind === "all" ? chipOn : chipOff}`}
          >
            All <span className="font-normal">{allCount}</span>
          </button>
          {shownKinds.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => pickKind(k)}
              className={`${chipBase} ${kind === k ? chipOn : chipOff}`}
            >
              <span aria-hidden="true">{KIND_LABELS[k].emoji}</span>
              {KIND_LABELS[k].plural} <span className="font-normal">{kindCounts[k] ?? 0}</span>
            </button>
          ))}
        </div>

        <div role="group" aria-labelledby="ideas-topic-label" className="flex flex-wrap items-center gap-2">
          <span id="ideas-topic-label" className="w-full text-xs font-bold uppercase tracking-widest text-ink-muted">
            Topic
          </span>
          <button
            type="button"
            aria-pressed={topic === "all"}
            onClick={() => pickTopic("all")}
            className={`${chipBase} ${topic === "all" ? chipOn : chipOff}`}
          >
            Any topic
          </button>
          {shownTopics.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={topic === t}
              onClick={() => pickTopic(t)}
              className={`${chipBase} ${topic === t ? chipOn : chipOff}`}
            >
              {TOPIC_LABELS[t]} <span className="font-normal">{topicCounts[t] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <p ref={resultsRef} className="mt-6 scroll-mt-20 text-sm text-ink-muted" aria-live="polite">
        {visible.length} idea{visible.length !== 1 ? "s" : ""}
        {q && ` matching “${search.trim()}”`}
        {pickedIdea && visible.includes(pickedIdea) ? `. Picked: ${pickedIdea.title}` : ""}
      </p>

      {visible.length > 0 && (
        <ul className="mt-4 grid gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {visible.map((idea, i) => {
            const isPicked = idea.slug === picked;
            return (
              <li key={idea.slug} className={i >= phoneShown ? "hidden sm:block" : undefined}>
                <article
                  id={idea.slug}
                  tabIndex={-1}
                  ref={(el) => {
                    if (el) cardRefs.current.set(idea.slug, el);
                    else cardRefs.current.delete(idea.slug);
                  }}
                  style={{ "--tilt": TILTS[i % TILTS.length] } as React.CSSProperties}
                  className={`${styles.note} ${isPicked ? `${styles.picked} ring-4 ring-brand` : ""} flex h-full scroll-mt-40 flex-col rounded-2xl border border-t-[6px] border-line bg-surface-raised p-4 shadow-sm sm:scroll-mt-24 sm:border-t-8 sm:p-6 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${KIND_STRIPES[idea.kind]}`}
                >
                  <div className="hidden items-start justify-between gap-3 sm:flex">
                    <span
                      aria-hidden="true"
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface-muted text-3xl"
                    >
                      {idea.emoji}
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Badge tone={KIND_TONES[idea.kind]}>{KIND_LABELS[idea.kind].singular}</Badge>
                      {idea.year && (
                        <span className="text-xs font-medium text-ink-muted">{idea.year}</span>
                      )}
                    </div>
                  </div>
                  <h3 className="flex items-start gap-2 text-lg font-bold text-ink sm:mt-4 sm:block">
                    <span aria-hidden="true" className="sm:hidden">
                      {idea.emoji}
                    </span>
                    <a href={`#${idea.slug}`} className="hover:text-brand">
                      {idea.title}
                    </a>
                  </h3>
                  {idea.blurb && (
                    <>
                      <p
                        id={`${idea.slug}-blurb`}
                        className={`mt-2 text-sm leading-relaxed text-ink-muted ${expanded.has(idea.slug) ? "" : "line-clamp-3 sm:line-clamp-none"}`}
                      >
                        {idea.blurb}
                      </p>
                      {idea.blurb.length > LONG_BLURB && (
                        <button
                          type="button"
                          aria-expanded={expanded.has(idea.slug)}
                          aria-controls={`${idea.slug}-blurb`}
                          aria-label={`${expanded.has(idea.slug) ? "Show less" : "Read more"} about ${idea.title}`}
                          onClick={() => toggleExpanded(idea.slug)}
                          className="mt-1 self-start text-sm font-semibold text-brand underline underline-offset-2 sm:hidden"
                        >
                          {expanded.has(idea.slug) ? "Show less" : "Read more"}
                        </button>
                      )}
                    </>
                  )}
                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3 sm:pt-4">
                    {/* On phones the kind and year move down here, so the card starts with its title */}
                    <span className="sm:hidden">
                      <Badge tone={KIND_TONES[idea.kind]}>{KIND_LABELS[idea.kind].singular}</Badge>
                    </span>
                    {idea.year && <span className="mr-1 text-xs font-medium text-ink-muted sm:hidden">{idea.year}</span>}
                    {idea.topics.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => pickTopic(t)}
                        aria-label={`Show ${TOPIC_LABELS[t]} ideas`}
                        className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:text-brand"
                      >
                        #{TOPIC_LABELS[t]}
                      </button>
                    ))}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
      {visible.length > phoneShown && (
        <button
          type="button"
          onClick={() => setPhoneShown((n) => n + PHONE_PAGE)}
          className="mt-6 flex min-h-11 w-full items-center justify-center rounded-full border border-line bg-surface-raised px-6 py-3 text-base font-semibold text-ink sm:hidden"
        >
          Show more ideas ({visible.length - phoneShown} left)
        </button>
      )}
      {visible.length === 0 && (
        <div className="mt-12 text-center">
          <p className="text-lg text-ink-muted">No ideas match that yet.</p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 text-sm font-semibold text-brand underline underline-offset-2"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
