import type { Testimonial, TestimonialTopic } from "@/lib/types";

export const TESTIMONIAL_TOPICS: readonly TestimonialTopic[] = ["ai", "mentoring", "teaching", "teamwork", "community"];

/** Testimonials tagged with a topic, featured ones first, in file order otherwise */
export function testimonialsByTopic(
  testimonials: Testimonial[],
  topic: TestimonialTopic,
  limit = Infinity,
): Testimonial[] {
  const tagged = testimonials.filter((t) => t.topics.includes(topic));
  const ordered = [...tagged.filter((t) => t.featured), ...tagged.filter((t) => !t.featured)];
  return ordered.slice(0, limit);
}

/** Newest first by `date`; undated ones go last, in file order */
export function testimonialsNewestFirst(testimonials: Testimonial[]): Testimonial[] {
  const dated = testimonials.filter((t) => t.date);
  const undated = testimonials.filter((t) => !t.date);
  return [...dated.sort((a, b) => b.date!.localeCompare(a.date!)), ...undated];
}

/** Organizations with no company logo to show: a blank organization or freelance work */
const NO_LOGO = new Set(["", "self-employed"]);

/**
 * The logo for a testimonial's organization: the one in organizations.json
 * when it has one, otherwise `/images/organizations/<slug>.svg|png` when that
 * file exists (`fileExists` gets the public path), otherwise none.
 */
export function testimonialLogo(
  organization: string,
  orgLogos: ReadonlyMap<string, string>,
  fileExists: (publicPath: string) => boolean,
): string | undefined {
  const key = organization.trim().toLowerCase();
  if (NO_LOGO.has(key)) return undefined;
  const stored = orgLogos.get(key);
  if (stored) return stored;
  const slug = key.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return [".svg", ".png"].map((ext) => `/images/organizations/${slug}${ext}`).find(fileExists);
}
