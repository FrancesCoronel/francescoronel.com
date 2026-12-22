import { renderShareCard } from "@/components/og/share-card";
import { getCategoryBySlug, getPost } from "@/lib/content";
import { SHARE_CARD_SIZE, shareCardLabel } from "@/lib/share-card";

export const size = SHARE_CARD_SIZE;
export const contentType = "image/jpeg";
export const alt = "Blog post by Frances Coronel";

/**
 * Cards render on the first request and are then cached, instead of at build time. Drawing all
 * ~700 cards took about two thirds of `next build`; a card is only fetched when a post is shared.
 * An empty list (rather than no export) keeps the route cached instead of rendering every request.
 */
export function generateStaticParams(): { slug: string }[] {
  return [];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  const category = post?.categories[0] ? getCategoryBySlug(post.categories[0]) : undefined;
  return renderShareCard({
    label: shareCardLabel(category?.name, post?.date ?? ""),
    title: post?.title ?? "Frances Coronel",
    // Small images (most project logos) fall back to the title card
    image: post?.featuredImage || undefined,
  });
}
