import Link from "next/link";
import type { Testimonial } from "@/lib/types";
import { OrgLogo } from "@/components/ui/org-logo";

const TRUNCATE_LENGTH = 280;

/** A real organization to show a logo or its first letter for; not blank or freelance */
function hasCompany(organization: string): boolean {
  const name = organization.trim().toLowerCase();
  return name !== "" && name !== "self-employed";
}

export function TestimonialCard({
  testimonial,
}: {
  testimonial: Testimonial;
}) {
  const isLong = testimonial.quote.length > TRUNCATE_LENGTH;
  const displayQuote = isLong
    ? testimonial.quote.slice(0, TRUNCATE_LENGTH).trimEnd() + "..."
    : testimonial.quote;

  const showLogo = Boolean(testimonial.logo) || hasCompany(testimonial.organization);

  return (
    <Link
      href={`/testimonials/${testimonial.slug}`}
      className="group flex flex-col rounded-2xl border border-line bg-surface-raised p-6 transition-all hover:border-horchata-400 shadow-card hover:shadow-card-hover dark:hover:border-navy-500"
    >
      <p className="flex-1 text-sm italic leading-relaxed text-navy-700 dark:text-horchata-200">
        &ldquo;{displayQuote}&rdquo;
      </p>
      <footer className="mt-4 flex items-center gap-3 border-t border-horchata-100 pt-4 dark:border-navy-700">
        {showLogo && (
          <OrgLogo
            src={testimonial.logo}
            name={testimonial.organization}
            size={32}
            decorative
            className="h-8 w-8 shrink-0 object-contain"
            avatarClassName="shrink-0"
          />
        )}
        <p className="text-xs text-navy-600 dark:text-horchata-400">
          {testimonial.role}
          {testimonial.organization && ` at ${testimonial.organization}`}
        </p>
      </footer>
    </Link>
  );
}
