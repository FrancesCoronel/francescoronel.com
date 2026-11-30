import Link from "next/link";
import { BlogCard } from "@/components/ui/blog-card";
import { SectionHeader } from "@/components/ui/section-header";
import type { BlogPost } from "@/lib/types";

interface PressSectionProps {
  /** The newest posts in the Press category, already trimmed to what should show */
  posts: BlogPost[];
  /** How many posts the Press category has in all, for the "View all" link */
  total: number;
  categoryImages?: Record<string, string>;
  /** Render without its own section, to sit inside another section */
  bare?: boolean;
}

/**
 * Press mentions pulled from the Press category, so a post shows up here as
 * soon as it gets that category. Links to /categories/press for the full list.
 */
export function PressSection({ posts, total, categoryImages, bare }: PressSectionProps) {
  if (posts.length === 0) return null;

  const content = (
    <>
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader label="Press" title="In the Press 📰" size="sm" />
        <Link
          href="/categories/press"
          className="text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400 dark:hover:text-horchata-200"
        >
          View all {total} →
        </Link>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <BlogCard key={post.slug} post={post} categoryImages={categoryImages} basePath="/posts" hideReadingTime hideCategories={["press"]} />
        ))}
      </div>
    </>
  );

  if (bare) return <div className="mt-16">{content}</div>;

  return (
    <section className="border-y border-horchata-200 bg-horchata-100 py-16 md:py-20 dark:border-navy-700 dark:bg-navy-950">
      <div className="mx-auto max-w-[var(--container-max)] px-6">{content}</div>
    </section>
  );
}
