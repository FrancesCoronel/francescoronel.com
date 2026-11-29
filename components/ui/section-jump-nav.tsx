"use client";

import { useEffect, useState } from "react";

export interface JumpLink {
  id: string;
  label: string;
}

/**
 * A sticky row of links to the sections of a long page. It sits under the
 * site nav and highlights the section being read.
 */
export function SectionJumpNav({ links }: { links: JumpLink[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      // The current section is the last one whose top has passed 40% of the viewport
      const line = window.innerHeight * 0.4;
      let current: string | null = null;
      for (const { id } of links) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [links]);

  return (
    <nav
      aria-label="On this page"
      className="sticky top-[57px] z-40 border-b border-line bg-surface/95 backdrop-blur-lg"
    >
      <ul className="mx-auto flex max-w-[var(--container-max)] gap-2 overflow-x-auto px-6 py-3 [scrollbar-width:none]">
        {links.map(({ id, label }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              className={`block rounded-full border px-4 py-1.5 text-2xs font-semibold transition-colors ${
                active === id
                  ? "border-brand-fill bg-brand-fill text-on-brand"
                  : "border-line text-ink hover:border-brand hover:text-brand"
              }`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
