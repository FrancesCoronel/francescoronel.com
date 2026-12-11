"use client";

import { useId, useState } from "react";
import { SectionHeader } from "@/components/ui/section-header";

interface BioVariant {
  label: string;
  content: React.ReactNode;
}

interface BioSectionProps {
  variants: BioVariant[];
  /** Rendered below the bio, inside the same section */
  children?: React.ReactNode;
}

/**
 * One bio at a time. The first variant shows by default; the tabs swap in the
 * other lengths and voices for anyone who needs to copy one.
 */
export function BioSection({ variants, children }: BioSectionProps) {
  const [current, setCurrent] = useState(0);
  const base = useId();
  if (variants.length === 0) return null;

  return (
    <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        <SectionHeader label="Hello" title="Bio 📝" size="md" />
        <div role="tablist" aria-label="Bio versions" className="mt-8 flex flex-wrap gap-2">
          {variants.map((variant, i) => (
            <button
              key={variant.label}
              id={`${base}-tab-${i}`}
              role="tab"
              type="button"
              aria-selected={current === i}
              aria-controls={`${base}-panel-${i}`}
              tabIndex={current === i ? 0 : -1}
              onClick={() => setCurrent(i)}
              onKeyDown={(e) => {
                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                const next = (i + (e.key === "ArrowRight" ? 1 : -1) + variants.length) % variants.length;
                setCurrent(next);
                document.getElementById(`${base}-tab-${next}`)?.focus();
              }}
              className={`rounded-full border px-4 py-1.5 text-2xs font-semibold transition-colors ${
                current === i
                  ? "border-brand-fill bg-brand-fill text-on-brand"
                  : "border-line bg-surface-raised text-ink hover:border-brand hover:text-brand"
              }`}
            >
              {variant.label}
            </button>
          ))}
        </div>
        {variants.map((variant, i) => (
          <div
            key={variant.label}
            id={`${base}-panel-${i}`}
            role="tabpanel"
            aria-labelledby={`${base}-tab-${i}`}
            hidden={current !== i}
            className="mt-4 max-w-3xl space-y-4 rounded-2xl border border-line bg-surface-raised p-6 text-base leading-relaxed text-ink-muted md:p-8"
          >
            {variant.content}
          </div>
        ))}
        {children}
      </div>
    </section>
  );
}
