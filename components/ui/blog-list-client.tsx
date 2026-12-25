"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { BlogCard } from "./blog-card";
import type { Category } from "@/lib/types";
import { PaginationNav } from "./pagination-nav";
import { trackEvent } from "@/lib/analytics";
import { YearScrubber, countYears, postYear } from "./year-scrubber";

interface PostSummary {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readingTime: string;
  featuredImage: string;
  cardEmoji?: string;
  cardImage?: string;
  categories: string[];
}

const POSTS_PER_PAGE = 18;

export function BlogListClient({
  posts,
  categories,
}: {
  posts: PostSummary[];
  categories: Category[];
}) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const categoryImages = useMemo(() => {
    const map: Record<string, string> = {};
    for (const cat of categories) {
      if (cat.image) map[cat.slug] = cat.image;
    }
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    if (!activeCategory) return posts;
    return posts.filter((p) => p.categories.includes(activeCategory));
  }, [posts, activeCategory]);

  const totalPages = Math.ceil(filtered.length / POSTS_PER_PAGE);
  const paginated = filtered.slice(
    (page - 1) * POSTS_PER_PAGE,
    page * POSTS_PER_PAGE
  );

  const years = useMemo(() => countYears(filtered), [filtered]);
  const [jumpedYear, setJumpedYear] = useState<string | null>(null);
  const activeYear = jumpedYear ?? (paginated[0] ? postYear(paginated[0].date) : null);
  const gridRef = useRef<HTMLDivElement>(null);
  // A new object on every tap, so tapping the year already shown still scrolls
  const [jump, setJump] = useState<{ card: number } | null>(null);

  function goToPage(p: number) {
    setJumpedYear(null);
    setPage(p);
  }

  function handleYearJump(year: string) {
    // Always found: the chips come from these same posts
    const index = filtered.findIndex((p) => postYear(p.date) === year);
    setJumpedYear(year);
    setPage(Math.floor(index / POSTS_PER_PAGE) + 1);
    setJump({ card: index % POSTS_PER_PAGE });
  }

  // After a year jump renders, bring that year's first card to the top,
  // below the sticky nav and year row
  useEffect(() => {
    if (!jump) return;
    // The card exists: the jump set the page that holds it in the same render
    const card = gridRef.current!.children[jump.card];
    window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - 128 });
  }, [jump]);

  function handleCategoryClick(slug: string) {
    if (activeCategory !== slug) trackEvent("filter_posts", { category: slug });
    setActiveCategory(activeCategory === slug ? null : slug);
    goToPage(1);
  }

  return (
    <>
      {/* Category Filters */}
      {categories.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => {
              setActiveCategory(null);
              goToPage(1);
            }}
            className={`inline-flex cursor-pointer items-center rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              !activeCategory
                ? "bg-horchata-700 text-white dark:bg-brand-fill dark:text-on-brand"
                : "bg-horchata-100 text-horchata-800 hover:bg-horchata-200 dark:bg-navy-700 dark:text-white/70 dark:hover:bg-navy-600 dark:hover:text-white"
            }`}
          >
            All ({posts.length})
          </button>
          {categories.filter((cat) => (cat.count ?? 0) > 0).map((cat) => (
            <button
              key={cat.slug}
              onClick={() => handleCategoryClick(cat.slug)}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                activeCategory === cat.slug
                  ? "bg-horchata-700 text-white dark:bg-brand-fill dark:text-on-brand"
                  : "bg-horchata-100 text-horchata-800 hover:bg-horchata-200 dark:bg-navy-700 dark:text-white/70 dark:hover:bg-navy-600 dark:hover:text-white"
              }`}
            >
              {cat.image ? (
                <img src={cat.image} alt="" className="h-5 w-5 object-contain" aria-hidden="true" fetchPriority="low" />
              ) : cat.emoji ? (
                <span aria-hidden="true">{cat.emoji}</span>
              ) : null}
              {cat.name} {cat.count != null && `(${cat.count})`}
            </button>
          ))}
        </div>
      )}

      {/* Results count */}
      <p className="mt-6 text-sm text-navy-600 dark:text-horchata-400">
        Showing {paginated.length} of {filtered.length} posts
        {activeCategory && ` in "${activeCategory}"`}
      </p>

      <YearScrubber years={years} activeYear={activeYear} onJump={handleYearJump} />

      {/* Blog Grid */}
      <h2 className="sr-only">Posts</h2>
      <div ref={gridRef} className="mt-6 grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {paginated.map((post) => (
          <BlogCard key={post.slug} post={post as never} categoryImages={categoryImages} basePath="/posts" />
        ))}
      </div>

      <PaginationNav page={page} totalPages={totalPages} onPage={goToPage} />

      {/* Empty state */}
      {paginated.length === 0 && (
        <div className="mt-12 text-center">
          <p className="text-lg text-navy-600 dark:text-horchata-400">
            No posts found in this category.
          </p>
          <button
            onClick={() => {
              setActiveCategory(null);
              goToPage(1);
            }}
            className="mt-4 text-sm font-medium text-horchata-800 hover:text-horchata-700 dark:text-horchata-400"
          >
            Show all posts
          </button>
        </div>
      )}
    </>
  );
}
