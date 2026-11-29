"use client";

import { Children, isValidElement, useRef, useState, type ReactElement, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";

type ListElement = ReactElement<{ children?: ReactNode }>;

/** The <li> elements of the first markdown list among the children */
function listItems(children: ReactNode): ListElement[] {
  const list = Children.toArray(children).find(
    (child): child is ListElement => isValidElement(child) && (child.type === "ul" || child.type === "ol"),
  );
  if (!list) return [];
  return Children.toArray(list.props.children).filter((item): item is ListElement => isValidElement(item));
}

/** A random index below `count`, never `previous` when there is a choice */
function pickIndex(count: number, previous: number | null) {
  const i = Math.floor(Math.random() * count);
  return count > 1 && i === previous ? (i + 1) % count : i;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function CopyIcon({ done }: { done: boolean }) {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {done ? (
        <path d="M20 6 9 17l-5-5" />
      ) : (
        <>
          <rect x="9" y="9" width="12" height="12" rx="2" />
          <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
        </>
      )}
    </svg>
  );
}

/**
 * Shows a markdown list as numbered cards, each with a copy button, plus
 * "Random" and "Share" buttons. Wrap a list in an MDX post with it:
 *
 *   <CardList label="insult">
 *
 *   - first item
 *   - second item
 *
 *   </CardList>
 */
export function CardList({ children, label = "item" }: { children: ReactNode; label?: string }) {
  const items = listItems(children);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  const [copied, setCopied] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [shared, setShared] = useState(false);

  if (items.length === 0) return <>{children}</>;

  // Every card is mounted by the time its button is clicked
  const textOf = (i: number) => String(refs.current[i]?.querySelector("[data-card-text]")?.textContent).trim();

  const copy = async (i: number) => {
    if (await copyText(textOf(i))) {
      setCopied(i);
      window.setTimeout(() => setCopied((c) => (c === i ? null : c)), 1500);
    }
    trackEvent("list_action", { action: "copy", item: i + 1 });
  };

  const random = () => {
    const i = pickIndex(items.length, picked);
    setPicked(i);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    refs.current[i]?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    refs.current[i]?.focus({ preventScroll: true });
    trackEvent("list_action", { action: "random" });
  };

  const share = async () => {
    const url = window.location.href.split("#")[0];
    let done = false;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: document.title, url });
        done = true;
      } catch {
        // Cancelled or refused: nothing to do
      }
    } else {
      done = await copyText(url);
      if (done) {
        setShared(true);
        window.setTimeout(() => setShared(false), 1500);
      }
    }
    trackEvent("list_action", { action: "share", status: done ? "ok" : "cancelled" });
  };

  return (
    <div className="not-prose my-6">
      <div className="mb-4 flex flex-wrap gap-3">
        <Button size="sm" onClick={random}>
          <span aria-hidden="true">🎲</span> Random {label}
        </Button>
        <Button size="sm" variant="secondary" onClick={share}>
          <span aria-hidden="true">🔗</span> {shared ? "Link copied" : "Share the list"}
        </Button>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2">
        {items.map((item, i) => (
          <li
            key={i}
            id={`${label}-${i + 1}`}
            ref={(el) => {
              refs.current[i] = el;
            }}
            tabIndex={-1}
            className={`relative scroll-mt-24 rounded-2xl border bg-surface-raised py-4 pl-14 pr-14 text-base leading-relaxed text-ink outline-none transition-shadow ${
              picked === i ? "border-brand shadow-lg ring-2 ring-brand" : "border-line"
            }`}
          >
            <span
              aria-hidden="true"
              className="absolute left-4 top-4 flex h-7 w-7 items-center justify-center rounded-full bg-brand-fill text-2xs font-bold text-on-brand"
            >
              {i + 1}
            </span>
            <span data-card-text>{item.props.children}</span>
            <button
              type="button"
              onClick={() => copy(i)}
              aria-label={copied === i ? `Copied ${label} ${i + 1}` : `Copy ${label} ${i + 1}`}
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
            >
              <CopyIcon done={copied === i} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
