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
