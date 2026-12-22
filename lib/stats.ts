import { getAllBlogPosts } from "@/lib/content";

/** Rounds a count down for "N+" stats: 1,234 → 1000, 456 → 400, 37 → 30 */
export function roundDown(n: number): number {
  if (n >= 1000) return Math.floor(n / 1000) * 1000;
  if (n >= 100) return Math.floor(n / 100) * 100;
  return Math.floor(n / 10) * 10;
}

/**
 * The "N+ blog posts" stat, rounded down to the nearest ten so it stays close
 * to the real count. Every page that shows it uses this, so they always agree.
 */
export function blogPostStat(): string {
  return `${Math.floor(getAllBlogPosts().length / 10) * 10}+`;
}
