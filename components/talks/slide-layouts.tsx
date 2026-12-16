import Image from "next/image";
import type { ReactNode } from "react";
import { canOptimize, cn } from "@/lib/utils";

/**
 * Layouts for HTML slides in content/talks/<slug>.mdx. Each one fills the
 * 16:9 slide frame and sizes its text in container units (cqw), so a slide
 * reads the same inline, full screen and in the presenter view. Colors come
 * from the semantic tokens, so the slides follow the site's light and dark mode.
 */

function Photo({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return canOptimize(src) ? (
    <Image src={src} alt={alt} fill loading="eager" sizes="(min-width: 1024px) 40vw, 50vw" className={cn("object-cover", className)} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={cn("absolute inset-0 h-full w-full object-cover", className)} />
  );
}

function Frame({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("not-prose absolute inset-0 @container text-ink", className)}>{children}</div>;
}

/** Small uppercase label above a slide's heading, like the site's section labels. */
export function SlideLabel({ children }: { children: ReactNode }) {
  return <p className="text-[1.5cqw] font-bold uppercase tracking-widest text-brand">{children}</p>;
}

/** Title slide: a full-bleed photo under a dark scrim, with the title, subtitle and byline. */
export function SlideCover({ image, alt, title, subtitle, byline }: { image: string; alt: string; title: string; subtitle?: string; byline?: string }) {
  return (
    <Frame className="bg-navy-950">
      <Photo src={image} alt={alt} />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/20" />
      <div className="absolute inset-x-0 bottom-0 p-[6cqw] text-white">
        <h2 className={cn("font-bold leading-tight", title.length > 40 ? "max-w-[80cqw] text-[4.5cqw]" : "text-[6cqw]")}>{title}</h2>
        {subtitle && <p className="mt-[1cqw] text-[2.6cqw] text-white/85">{subtitle}</p>}
        {byline && <p className="mt-[3cqw] text-[1.6cqw] text-white/75">{byline}</p>}
      </div>
    </Frame>
  );
}

/** A photo on the left, the slide's content on the right. */
export function SlideSplit({ image, alt, children }: { image?: string; alt?: string; children: ReactNode }) {
  // Without a photo, the text gets the whole slide behind a brand bar, so a deck never has to repeat a picture.
  if (!image) {
    return (
      <Frame className="flex bg-surface-raised">
        <div className="w-[1.2cqw] shrink-0 bg-brand-fill" aria-hidden="true" />
        <div className="flex max-w-[78cqw] flex-col justify-center gap-[1.8cqw] px-[8cqw] text-[2.2cqw] leading-snug">{children}</div>
      </Frame>
    );
  }
  return (
    <Frame className="grid grid-cols-[2fr_3fr] bg-surface-raised">
      <div className="relative h-full overflow-hidden">
        <Photo src={image} alt={alt ?? ""} />
      </div>
      <div className="flex flex-col justify-center gap-[1.6cqw] p-[4.5cqw] text-[1.9cqw] leading-snug">{children}</div>
    </Frame>
  );
}

/** A slide of one big statement, centered, with an optional smaller line under it. */
export function SlideStatement({ label, children, sub }: { label?: string; children: ReactNode; sub?: ReactNode }) {
  return (
    <Frame className="flex flex-col items-center justify-center gap-[2cqw] bg-surface-raised p-[8cqw] text-center">
      {label && <SlideLabel>{label}</SlideLabel>}
      <div className="text-[5cqw] font-bold leading-tight">{children}</div>
      {sub && <div className="max-w-[70cqw] text-[2.2cqw] leading-snug text-ink-muted">{sub}</div>}
    </Frame>
  );
}

/** Opening slide of one of the talk's numbered sections ("Shift 1 of 5"). */
export function SlideSection({ label, emoji, title, subtitle }: { label: string; emoji: string; title: string; subtitle?: string }) {
  return (
    <Frame className="flex flex-col justify-center gap-[1.5cqw] bg-surface-muted p-[8cqw]">
      <SlideLabel>{label}</SlideLabel>
      <p className="text-[8cqw] leading-none" aria-hidden>
        {emoji}
      </p>
      <h2 className="max-w-[75cqw] text-[5.5cqw] font-bold leading-tight">{title}</h2>
      {subtitle && <p className="max-w-[70cqw] text-[2.6cqw] text-ink-muted">{subtitle}</p>}
    </Frame>
  );
}

/** "Old default" and "new default" side by side, with the takeaway under them. */
export function OldNew({ old, next, children }: { old: string; next: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-[1.6cqw]">
      <div className="grid grid-cols-2 gap-[1.4cqw]">
        <div className="rounded-[1.2cqw] border border-line bg-surface-muted p-[1.8cqw]">
          <p className="text-[1.3cqw] font-bold uppercase tracking-widest text-ink-muted">Old default</p>
          <p className="mt-[0.8cqw] text-[2.1cqw] font-bold leading-snug text-ink-muted line-through decoration-1">{old}</p>
        </div>
        <div className="rounded-[1.2cqw] bg-brand-fill p-[1.8cqw] text-on-brand">
          <p className="text-[1.3cqw] font-bold uppercase tracking-widest opacity-85">New default</p>
          <p className="mt-[0.8cqw] text-[2.1cqw] font-bold leading-snug">{next}</p>
        </div>
      </div>
      {children && <p className="text-[1.9cqw] leading-snug">{children}</p>}
    </div>
  );
}

/** A quote from the conference, with who said it. */
export function SlideQuote({ by, children }: { by: string; children: ReactNode }) {
  return (
    <figure className="border-l-[0.4cqw] border-brand pl-[1.8cqw]">
      <blockquote className="text-[2.3cqw] font-medium italic leading-snug">{children}</blockquote>
      <figcaption className="mt-[0.8cqw] text-[1.5cqw] font-bold text-ink-muted">{by}</figcaption>
    </figure>
  );
}

/** Big numbers side by side. */
export function SlideStats({ children }: { children: ReactNode }) {
  return <div className="flex gap-[4cqw]">{children}</div>;
}

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="text-[5cqw] font-bold leading-none text-brand">{value}</p>
      <p className="mt-[0.5cqw] text-[1.5cqw] font-bold text-ink-muted">{label}</p>
    </div>
  );
}

/** A grid of small cards: a heading with a short line each. Optional title and intro above it. */
export function SlideCards({ label, title, intro, columns = "3", children }: { label?: string; title?: string; intro?: ReactNode; columns?: "2" | "3" | "4" | "5"; children: ReactNode }) {
  // A string, since MDX here doesn't run JS expressions like columns={4}
  const cols = { "2": "grid-cols-2", "3": "grid-cols-3", "4": "grid-cols-4", "5": "grid-cols-5" }[columns] ?? "grid-cols-3";
  return (
    <Frame className="flex flex-col justify-center gap-[2cqw] bg-surface-raised p-[6cqw]">
      {label && <SlideLabel>{label}</SlideLabel>}
      {title && <h2 className="text-[4cqw] font-bold leading-tight">{title}</h2>}
      {intro && <div className="max-w-[80cqw] text-[2cqw] leading-snug text-ink-muted">{intro}</div>}
      <div className={cn("grid gap-[1.4cqw]", cols)}>{children}</div>
    </Frame>
  );
}

export function SlideCard({ emoji, title, children }: { emoji?: string; title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[1.2cqw] border border-line bg-surface-muted p-[1.8cqw]">
      <p className="text-[2cqw] font-bold leading-snug">
        {emoji && (
          <span className="mr-[0.6cqw]" aria-hidden>
            {emoji}
          </span>
        )}
        {title}
      </p>
      {children && <p className="mt-[0.6cqw] text-[1.6cqw] leading-snug text-ink-muted">{children}</p>}
    </div>
  );
}

/** The layouts, by the names the MDX in content/talks uses. */
export const slideComponents = {
  SlideCover,
  SlideSplit,
  SlideStatement,
  SlideSection,
  SlideLabel,
  OldNew,
  SlideQuote,
  SlideStats,
  Stat,
  SlideCards,
  SlideCard,
};
