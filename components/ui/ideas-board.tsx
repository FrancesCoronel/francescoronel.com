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
const TILTS = ["-1.2deg", "0.8deg", "-0.4deg", "1.3deg", "-0.9deg", "0.5deg"];

const chipBase =
  "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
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

  const kindCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const idea of ideas) counts[idea.kind] = (counts[idea.kind] ?? 0) + 1;
    return counts;
  }, [ideas]);

  const usedTopics = IDEA_TOPICS.filter((t) => ideas.some((i) => i.topics.includes(t)));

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
    setPicked(idea.slug);
    setRolls((n) => n + 1);
    trackEvent("idea_surprise", { idea: idea.slug, kind: idea.kind });
  }

  function clearFilters() {
    setKind("all");
    setTopic("all");
    setSearch("");
  }

  const pickedIdea = picked ? ideas.find((i) => i.slug === picked) : undefined;

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="w-full md:max-w-sm">
          <label htmlFor="ideas-search" className="text-sm font-semibold text-ink">
            Search ideas
          </label>
          <input
            id="ideas-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Try “AI” or “dogs”"
            className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-surface-raised px-4 py-2 text-base text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          />
        </div>
        <button
          type="button"
          onClick={surprise}
          disabled={visible.length === 0}
          data-track="Ideas surprise me"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand-fill px-6 py-3 text-base font-bold text-on-brand transition-colors hover:bg-brand-fill-hover disabled:opacity-50"
        >
          <span key={rolls} aria-hidden="true" className={rolls > 0 ? styles.rolling : undefined}>
            🎲
          </span>
          Surprise me
        </button>
      </div>

      <div className="mt-6" role="group" aria-label="Filter by kind">
        <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <button
            type="button"
            aria-pressed={kind === "all"}
            onClick={() => setKind("all")}
            className={`${chipBase} ${kind === "all" ? chipOn : chipOff}`}
          >
            All <span className="font-normal">{ideas.length}</span>
          </button>
          {IDEA_KINDS.filter((k) => kindCounts[k]).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={`${chipBase} ${kind === k ? chipOn : chipOff}`}
            >
              <span aria-hidden="true">{KIND_LABELS[k].emoji}</span>
              {KIND_LABELS[k].plural} <span className="font-normal">{kindCounts[k]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3" role="group" aria-label="Filter by topic">
        <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <button
            type="button"
            aria-pressed={topic === "all"}
            onClick={() => setTopic("all")}
            className={`${chipBase} ${topic === "all" ? chipOn : chipOff}`}
          >
            Any topic
          </button>
          {usedTopics.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={topic === t}
              onClick={() => setTopic(t)}
              className={`${chipBase} ${topic === t ? chipOn : chipOff}`}
            >
              {TOPIC_LABELS[t]}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-ink-muted" aria-live="polite">
        {visible.length} idea{visible.length !== 1 ? "s" : ""}
        {q && ` matching “${search.trim()}”`}
        {pickedIdea && visible.includes(pickedIdea) ? `. Picked: ${pickedIdea.title}` : ""}
      </p>

      {visible.length > 0 ? (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((idea, i) => {
            const isPicked = idea.slug === picked;
            return (
              <li key={idea.slug}>
                <article
                  id={idea.slug}
                  tabIndex={-1}
                  ref={(el) => {
                    if (el) cardRefs.current.set(idea.slug, el);
                    else cardRefs.current.delete(idea.slug);
                  }}
                  style={{ "--tilt": TILTS[i % TILTS.length] } as React.CSSProperties}
                  className={`${styles.note} ${isPicked ? `${styles.picked} ring-4 ring-brand` : ""} flex h-full scroll-mt-24 flex-col rounded-2xl border border-t-8 border-line bg-surface-raised p-6 shadow-sm hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${KIND_STRIPES[idea.kind]}`}
                >
                  <div className="flex items-start justify-between gap-3">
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
                  <h3 className="mt-4 text-lg font-bold text-ink">
                    <a href={`#${idea.slug}`} className="hover:text-brand">
                      {idea.title}
                    </a>
                  </h3>
                  {idea.blurb && <p className="mt-2 text-sm leading-relaxed text-ink-muted">{idea.blurb}</p>}
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                    {idea.topics.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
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
      ) : (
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
