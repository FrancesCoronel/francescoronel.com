import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { getAllTalks } from "@/lib/talks";
import { buildMetadata } from "@/lib/metadata";
import { canOptimize, formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { ButtonLink } from "@/components/ui/button";
import { ConnectCTA } from "@/components/sections/connect-cta";

export const metadata: Metadata = buildMetadata({
  title: "Slides",
  description: "Slide decks from Frances Coronel's talks and workshops, hosted right here so you can flip through them on any device.",
  path: "/talks",
});

export default function TalksPage() {
  const talks = getAllTalks();

  return (
    <>
      <PageHeader
        label="Talks"
        heading={<>Slides 🎞️</>}
        description="Decks from my talks and workshops. Flip through them here, or present one full screen."
        actions={
          <ButtonLink href="/speaking" variant="secondary" size="lg">
            Invite me to speak
          </ButtonLink>
        }
      />

      <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
        <div className="mx-auto max-w-[var(--container-max)] px-6">
          <SectionHeader label="Decks" title="Every Deck 🗂️" />
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {talks.map((talk) => (
              <li key={talk.slug}>
                <Link
                  href={`/talks/${talk.slug}`}
                  className="group block h-full overflow-hidden rounded-2xl border border-line bg-surface-raised transition-all hover:border-horchata-400 shadow-card hover:shadow-card-hover dark:hover:border-navy-500"
                >
                  <div className="relative aspect-video border-b border-line bg-white">
                    {talk.cover &&
                      (canOptimize(talk.cover) ? (
                        <Image src={talk.cover} alt="" fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-contain" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={talk.cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain" />
                      ))}
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-ink group-hover:text-brand">{talk.title}</h3>
                    <p className="mt-1 text-sm text-ink-muted">
                      {[talk.event, formatDate(talk.date)].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-2 text-xs font-bold uppercase tracking-widest text-ink-muted">
                      {talk.slides.length} slides
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ConnectCTA variant="invite" />
    </>
  );
}
