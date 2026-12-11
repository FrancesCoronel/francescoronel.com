import type { ReactNode } from "react";
import { ShowMore } from "@/components/ui/show-more";
import { Timeline } from "@/components/ui/timeline";

interface TimelineItem {
  title: string;
  subtitle: string;
  subtitleHref?: string;
  logo: string;
  slug: string;
  startDate: string;
  endDate: string | null;
  description: string;
  linkPrefix: string;
}

interface TimelineSectionProps {
  id: string;
  label: string;
  heading: string;
  items: TimelineItem[];
  dark?: boolean;
  /** Show only this many items at first, with a button for the rest */
  collapseAfter?: number;
  /** What the items are called on that button ("roles") */
  noun?: string;
  /** Button says "Show 5 earlier roles" (default) or "Show 5 more roles" */
  earlier?: boolean;
  /** Extra content rendered inside the same section, below the timeline */
  children?: ReactNode;
}

export function TimelineSection({
  id,
  label,
  heading,
  items,
  dark = false,
  collapseAfter,
  noun = "items",
  earlier = true,
  children,
}: TimelineSectionProps) {
  if (items.length === 0) return null;
  const collapse = collapseAfter !== undefined && items.length > collapseAfter;
  const shown = collapse ? items.slice(0, collapseAfter) : items;
  const rest = collapse ? items.slice(collapseAfter) : [];

  return (
    <section
      id={id}
      className={`scroll-mt-32 py-16 md:py-20 ${
        dark
          ? "border-y border-horchata-200 bg-horchata-100 dark:border-navy-700 dark:bg-navy-950"
          : ""
      }`}
    >
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
          {label}
        </p>
        <h2 className="mt-1 text-lg font-bold text-navy-900 dark:text-horchata-100 sm:text-2xl">
          {heading}
        </h2>
        <div className="mt-8">
          <Timeline items={shown} />
        </div>
        {collapse && (
          <ShowMore count={rest.length} noun={noun} earlier={earlier}>
            <div className="mt-8 sm:mt-10">
              <Timeline items={rest} />
            </div>
          </ShowMore>
        )}
        {children}
      </div>
    </section>
  );
}
