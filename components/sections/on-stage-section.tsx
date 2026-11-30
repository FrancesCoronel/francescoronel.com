import Image from "next/image";
import Link from "next/link";
import { SectionHeader } from "@/components/ui/section-header";

export interface StagePhoto {
  src: string;
  /** Describes the photo for screen readers */
  alt: string;
  /** Short caption: event name */
  caption: string;
  /** Talk or session title shown under the caption */
  talk?: string;
  href?: string;
}

/**
 * A strip of photos from talks and events. Scrolls sideways on phones and
 * becomes a grid on wider screens, to break up the text on long pages.
 */
export function OnStageSection({ photos, className = "py-16 md:py-20" }: { photos: StagePhoto[]; className?: string }) {
  if (photos.length === 0) return null;
  return (
    <section className={className}>
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeader label="Speaking" title="On Stage 🎤" size="md" />
          <Link href="/speaking" className="text-sm font-semibold text-brand hover:underline">
            All talks →
          </Link>
        </div>
      </div>
      <ul className="mx-auto mt-8 flex max-w-[var(--container-max)] snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:grid md:grid-cols-3 md:overflow-visible">
        {photos.map((photo) => {
          const inner = (
            <>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface-muted">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 768px) 380px, 75vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              </div>
              <p className="mt-3 text-sm font-bold text-ink group-hover:text-brand">{photo.caption}</p>
              {photo.talk && <p className="text-xs text-ink-muted">{photo.talk}</p>}
            </>
          );
          return (
            <li key={photo.src} className="w-[75vw] max-w-xs shrink-0 snap-start md:w-auto md:max-w-none">
              {photo.href ? (
                <Link href={photo.href} className="group block">
                  {inner}
                </Link>
              ) : (
                <div className="group">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
