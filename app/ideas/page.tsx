import type { Metadata } from "next";
import { buildMetadata } from "@/lib/metadata";
import { getIdeas, KIND_LABELS, IDEA_KINDS } from "@/lib/ideas";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { IdeasBoard } from "@/components/ui/ideas-board";
import { IdeasJsonLd } from "@/components/layout/json-ld";
import { ConnectCTA } from "@/components/sections/connect-cta";

const DESCRIPTION =
  "Ideas Frances Coronel hasn't built or written yet: AI story premises, startup ideas, and the posts and talks on her list.";

export const metadata: Metadata = buildMetadata({
  title: "Ideas",
  description: DESCRIPTION,
  path: "/ideas",
});

/** Three pinned notes for the header, one per main kind of idea */
const HEADER_NOTES = [
  { emoji: "🤖", label: "Stories", className: "-rotate-6 bg-info-soft" },
  { emoji: "🚀", label: "Startups", className: "rotate-3 bg-warning-soft" },
  { emoji: "✍🏽", label: "Posts", className: "-rotate-2 bg-success-soft" },
];

export default function IdeasPage() {
  const ideas = getIdeas();
  const counts = IDEA_KINDS.map((kind) => ({
    kind,
    count: ideas.filter((i) => i.kind === kind).length,
  })).filter((c) => c.count > 0);

  return (
    <>
      <IdeasJsonLd ideas={ideas} description={DESCRIPTION} />
      <PageHeader
        label="Notebook"
        heading="Ideas 💡"
        description="Where I park ideas I haven't built or written yet: story premises, startups and posts I keep meaning to write. They go back to 2021. Some I'll get to, most I won't. If one sparks something for you, take it and run, and tell me how it goes."
        aside={
          <div aria-hidden="true" className="flex items-end gap-3 sm:gap-4">
            {HEADER_NOTES.map((note) => (
              <div
                key={note.label}
                className={`flex h-28 w-24 flex-col items-center justify-center gap-2 rounded-2xl border border-line shadow-md sm:h-36 sm:w-32 ${note.className}`}
              >
                <span className="text-4xl sm:text-5xl">{note.emoji}</span>
                <span className="text-xs font-bold uppercase tracking-widest text-ink">
                  {note.label}
                </span>
              </div>
            ))}
          </div>
        }
      >
        <p className="mt-6 text-sm font-semibold text-ink-muted">
          {counts
            .map(({ kind, count }) =>
              `${count} ${count === 1 ? KIND_LABELS[kind].singular : KIND_LABELS[kind].plural}`.toLowerCase(),
            )
            .join(" · ")}
        </p>
      </PageHeader>

      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Browse" title="The Idea Board 📌" className="mb-8" />
          <IdeasBoard ideas={ideas} />
        </div>
      </section>

      <ConnectCTA />
    </>
  );
}
