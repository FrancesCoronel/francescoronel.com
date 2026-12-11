import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/lib/utils";
import { SectionHeader } from "@/components/ui/section-header";
import { ShowMore } from "@/components/ui/show-more";

interface Award {
  slug: string;
  title: string;
  date: string;
  url?: string;
  organization?: string;
  description?: string;
  image?: string;
}

interface AwardsSectionProps {
  awards: Award[];
  blogPostMap?: Record<string, string>;
  /** Slugs to feature as picture cards, in order. The rest sit behind "Show more" */
  featured?: string[];
  /** Picture to use for a featured award that has none of its own */
  imageFallbacks?: Record<string, string>;
}

const OPTIMIZED = /^\/|^https:\/\/gzqhczl3ehdy3foa\.public\.blob\.vercel-storage\.com\//;

function awardHref(award: Award, blogSlug?: string) {
  const isExternal = !blogSlug && !!award.url;
  const href = blogSlug ? `/posts/${blogSlug}` : award.url || `/awards/${award.slug}`;
  return { href, isExternal };
}

function ExternalIcon() {
  return (
    <svg
      className="ml-1.5 inline h-3.5 w-3.5 text-navy-600 transition-colors group-hover:text-horchata-700 dark:text-navy-500"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17L17 7M17 7H7M17 7v10" />
    </svg>
  );
}

function CardLink({ href, isExternal, className, children }: { href: string; isExternal: boolean; className: string; children: React.ReactNode }) {
  if (isExternal) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function FeaturedAwardCard({ award, blogSlug, image }: { award: Award; blogSlug?: string; image?: string }) {
  const { href, isExternal } = awardHref(award, blogSlug);
  return (
    <CardLink
      href={href}
      isExternal={isExternal}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised transition-shadow hover:shadow-lg"
    >
      <div className="relative aspect-[16/9] bg-surface-muted">
        {image &&
          (OPTIMIZED.test(image) ? (
            <Image src={image} alt="" fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
          ))}
      </div>
      <div className="p-5">
        <p className="text-xs font-semibold text-brand">{new Date(award.date).getUTCFullYear()}</p>
        <h3 className="mt-1 font-bold leading-snug text-ink group-hover:text-brand">
          {award.title}
          {isExternal && <ExternalIcon />}
        </h3>
        {award.description && (
          <p className="mt-2 line-clamp-2 text-sm text-ink-muted">{award.description}</p>
        )}
      </div>
    </CardLink>
  );
}

function CompactAwardRow({ award, blogSlug }: { award: Award; blogSlug?: string }) {
  const { href, isExternal } = awardHref(award, blogSlug);
  return (
    <li>
      <CardLink href={href} isExternal={isExternal} className="group flex items-baseline justify-between gap-4 py-3">
        <span className="text-sm font-medium text-ink group-hover:text-brand">
          {award.title}
          {isExternal && <ExternalIcon />}
        </span>
        <span className="shrink-0 text-xs text-ink-muted">{formatDate(award.date)}</span>
      </CardLink>
    </li>
  );
}

export function AwardsSection({ awards, blogPostMap = {}, featured, imageFallbacks = {} }: AwardsSectionProps) {
  if (awards.length === 0) return null;

  const top = featured
    ? featured.map((slug) => awards.find((a) => a.slug === slug)).filter((a): a is Award => !!a)
    : awards;
  const rest = featured
    ? awards.filter((a) => !featured.includes(a.slug)).sort((a, b) => b.date.localeCompare(a.date))
    : [];

  return (
    <section className="py-16 md:py-20">
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        <SectionHeader label="Recognition" title="Awards 🏆" size="md" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {top.map((award) => (
            <FeaturedAwardCard
              key={award.slug}
              award={award}
              blogSlug={blogPostMap[award.slug]}
              image={award.image || imageFallbacks[award.slug]}
            />
          ))}
        </div>
        {rest.length > 0 && (
          <ShowMore count={rest.length} noun="awards" earlier={false}>
            <ul className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface-raised px-5">
              {rest.map((award) => (
                <CompactAwardRow key={award.slug} award={award} blogSlug={blogPostMap[award.slug]} />
              ))}
            </ul>
          </ShowMore>
        )}
      </div>
    </section>
  );
}
